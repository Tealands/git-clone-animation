#include <chrono>
#include <cerrno>
#include <csignal>
#include <clocale>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <thread>
#include <vector>
#include <cwchar>
#include <wchar.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <unistd.h>

namespace {

volatile std::sig_atomic_t keep_running = 1;
volatile std::sig_atomic_t shutdown_signal = 0;

void stop_animation(int signal_number) {
    if (signal_number == SIGINT || shutdown_signal == 0) {
        shutdown_signal = signal_number;
    }
    keep_running = 0;
}

std::uint32_t color_for_hue(unsigned int hue) {
    const unsigned int position = (hue % 60) * 255 / 60;
    unsigned int red = 0;
    unsigned int green = 0;
    unsigned int blue = 0;

    switch (hue / 60) {
        case 0:
            red = 255;
            green = position;
            break;
        case 1:
            red = 255 - position;
            green = 255;
            break;
        case 2:
            green = 255;
            blue = position;
            break;
        case 3:
            green = 255 - position;
            blue = 255;
            break;
        case 4:
            red = position;
            blue = 255;
            break;
        default:
            red = 255;
            blue = 255 - position;
            break;
    }

    return (red << 16) | (green << 8) | blue;
}

void clear_animation_frame(std::size_t width) {
    for (std::size_t i = 0; i < width; ++i) {
        std::cout << '\b';
    }
    for (std::size_t i = 0; i < width; ++i) {
        std::cout << ' ';
    }
    for (std::size_t i = 0; i < width; ++i) {
        std::cout << '\b';
    }
}

class FrameJsonParser {
public:
    explicit FrameJsonParser(const std::string& json)
        : json_(json), position_(0) {}

    bool parse(std::vector<std::string>& frames) {
        skip_whitespace();
        if (!consume('[')) {
            return fail("expected an array");
        }

        skip_whitespace();
        if (consume(']')) {
            return fail("frame array must not be empty");
        }

        while (true) {
            skip_whitespace();
            std::string frame;
            if (!parse_string(frame)) {
                return false;
            }
            frames.push_back(frame);

            skip_whitespace();
            if (consume(']')) {
                break;
            }
            if (!consume(',')) {
                return fail("expected ',' or ']'");
            }
        }

        skip_whitespace();
        if (position_ != json_.size()) {
            return fail("unexpected content after the frame array");
        }
        return true;
    }

    const std::string& error() const {
        return error_;
    }

private:
    bool parse_string(std::string& value) {
        if (!consume('"')) {
            return fail("expected a frame string");
        }

        while (position_ < json_.size()) {
            const unsigned char character =
                static_cast<unsigned char>(json_[position_++]);
            if (character == '"') {
                return true;
            }
            if (character < 0x20 || character == 0x7F) {
                return fail("unescaped control character in frame string");
            }
            if (character != '\\') {
                value += static_cast<char>(character);
                continue;
            }
            if (position_ == json_.size()) {
                return fail("incomplete escape sequence");
            }

            const char escaped = json_[position_++];
            switch (escaped) {
                case '"': value += '"'; break;
                case '\\': value += '\\'; break;
                case '/': value += '/'; break;
                case 'b':
                case 'f':
                case 'n':
                case 'r':
                case 't':
                    return fail("control characters are not allowed in frames");
                case 'u':
                    if (!parse_unicode_escape(value)) {
                        return false;
                    }
                    break;
                default:
                    return fail("invalid escape sequence");
            }
        }
        return fail("unterminated frame string");
    }

    bool parse_unicode_escape(std::string& value) {
        std::uint32_t code_point = 0;
        if (!parse_hex_quad(code_point)) {
            return false;
        }

        if (code_point >= 0xD800 && code_point <= 0xDBFF) {
            if (position_ + 2 > json_.size()
                || json_[position_] != '\\'
                || json_[position_ + 1] != 'u') {
                return fail("missing low surrogate");
            }
            position_ += 2;
            std::uint32_t low_surrogate = 0;
            if (!parse_hex_quad(low_surrogate)
                || low_surrogate < 0xDC00 || low_surrogate > 0xDFFF) {
                return fail("invalid low surrogate");
            }
            code_point = 0x10000 + ((code_point - 0xD800) << 10)
                + (low_surrogate - 0xDC00);
        } else if (code_point >= 0xDC00 && code_point <= 0xDFFF) {
            return fail("unexpected low surrogate");
        }
        if (code_point < 0x20
            || (code_point >= 0x7F && code_point <= 0x9F)) {
            return fail("control characters are not allowed in frames");
        }

        if (code_point <= 0x7F) {
            value += static_cast<char>(code_point);
        } else if (code_point <= 0x7FF) {
            value += static_cast<char>(0xC0 | (code_point >> 6));
            value += static_cast<char>(0x80 | (code_point & 0x3F));
        } else if (code_point <= 0xFFFF) {
            value += static_cast<char>(0xE0 | (code_point >> 12));
            value += static_cast<char>(0x80 | ((code_point >> 6) & 0x3F));
            value += static_cast<char>(0x80 | (code_point & 0x3F));
        } else {
            value += static_cast<char>(0xF0 | (code_point >> 18));
            value += static_cast<char>(0x80 | ((code_point >> 12) & 0x3F));
            value += static_cast<char>(0x80 | ((code_point >> 6) & 0x3F));
            value += static_cast<char>(0x80 | (code_point & 0x3F));
        }
        return true;
    }

    bool parse_hex_quad(std::uint32_t& value) {
        if (json_.size() - position_ < 4) {
            return fail("incomplete Unicode escape");
        }
        value = 0;
        for (int i = 0; i < 4; ++i) {
            const char digit = json_[position_++];
            value <<= 4;
            if (digit >= '0' && digit <= '9') {
                value |= digit - '0';
            } else if (digit >= 'a' && digit <= 'f') {
                value |= digit - 'a' + 10;
            } else if (digit >= 'A' && digit <= 'F') {
                value |= digit - 'A' + 10;
            } else {
                return fail("invalid Unicode escape");
            }
        }
        return true;
    }

    void skip_whitespace() {
        while (position_ < json_.size()
               && (json_[position_] == ' ' || json_[position_] == '\t'
                   || json_[position_] == '\n' || json_[position_] == '\r')) {
            ++position_;
        }
    }

    bool consume(char expected) {
        if (position_ < json_.size() && json_[position_] == expected) {
            ++position_;
            return true;
        }
        return false;
    }

    bool fail(const char* message) {
        error_ = message;
        return false;
    }

    const std::string& json_;
    std::size_t position_;
    std::string error_;
};

bool load_frames(const char* path, std::vector<std::string>& frames,
                 std::string& error) {
    std::ifstream file(path);
    if (!file) {
        error = std::string("Could not open animation JSON: ") + path;
        return false;
    }

    const std::string json((std::istreambuf_iterator<char>(file)),
                           std::istreambuf_iterator<char>());
    if (file.bad()) {
        error = std::string("Could not read animation JSON: ") + path;
        return false;
    }

    FrameJsonParser parser(json);
    if (!parser.parse(frames)) {
        error = std::string("Invalid animation JSON in ") + path + ": "
            + parser.error();
        return false;
    }
    return true;
}

bool get_display_width(const std::string& frame, std::size_t& width) {
    std::mbstate_t state = {};
    std::size_t offset = 0;
    width = 0;

    while (offset < frame.size()) {
        wchar_t character = 0;
        const std::size_t converted = std::mbrtowc(
            &character, frame.data() + offset, frame.size() - offset, &state);
        if (converted == static_cast<std::size_t>(-1)
            || converted == static_cast<std::size_t>(-2) || converted == 0) {
            return false;
        }

        const int character_width = ::wcwidth(character);
        if (character_width < 0) {
            return false;
        }
        width += static_cast<std::size_t>(character_width);
        offset += converted;
    }
    return true;
}

pid_t start_audio_player(const char* audio_file) {
    const pid_t player_pid = fork();
    if (player_pid == -1) {
        std::perror("Could not start audio player");
        return -1;
    }

    if (player_pid == 0) {
        execlp("ffplay", "ffplay", "-nodisp", "-autoexit", "-loglevel", "error",
               audio_file, static_cast<char*>(nullptr));
        execlp("mpg123", "mpg123", "-q", audio_file, static_cast<char*>(nullptr));
        execlp("mpv", "mpv", "--no-video", "--really-quiet", audio_file,
               static_cast<char*>(nullptr));
        execlp("cvlc", "cvlc", "--intf", "dummy", "--play-and-exit", "--quiet",
               audio_file, static_cast<char*>(nullptr));
        const char message[] =
            "No supported MP3 player found (tried ffplay, mpg123, mpv, cvlc)\n";
        std::size_t bytes_written = 0;
        while (bytes_written < sizeof(message) - 1) {
            const ssize_t result = write(STDERR_FILENO, message + bytes_written,
                                         sizeof(message) - 1 - bytes_written);
            if (result > 0) {
                bytes_written += static_cast<std::size_t>(result);
            } else if (result == -1 && errno == EINTR) {
                continue;
            } else {
                std::perror("Could not report missing MP3 player");
                break;
            }
        }
        _exit(127);
    }

    return player_pid;
}

int stop_audio_player(pid_t audio_pid, bool user_cancelled = false) {
    const bool sent_stop_signal = kill(audio_pid, SIGTERM) == 0;
    int audio_status = 0;
    if (!sent_stop_signal && errno != ESRCH) {
        std::perror("Could not stop audio player");
        audio_status = 1;
    }

    int player_status = 0;
    pid_t wait_result;
    do {
        wait_result = waitpid(audio_pid, &player_status, 0);
    } while (wait_result == -1 && errno == EINTR);

    if (wait_result == -1) {
        std::perror("Could not wait for audio player");
        audio_status = 1;
    } else if (WIFEXITED(player_status)) {
        const int player_exit_status = WEXITSTATUS(player_status);
        if (player_exit_status != 0
            && !user_cancelled
            && !(sent_stop_signal && player_exit_status == 123)) {
            std::cerr << "Audio player exited with status "
                      << player_exit_status << '\n';
            audio_status = 1;
        }
    } else if (!user_cancelled
               && (!WIFSIGNALED(player_status)
                   || (WTERMSIG(player_status) != SIGINT
                       && (!sent_stop_signal || WTERMSIG(player_status) != SIGTERM)))) {
        std::cerr << "Audio player stopped unexpectedly\n";
        audio_status = 1;
    }

    return audio_status;
}

}  // namespace

int main(int argc, char* argv[]) {
    if (argc != 3) {
        std::cerr << "Usage: " << argv[0]
                  << " <mp3-file> <animation-json>\n";
        return 2;
    }

    std::setlocale(LC_CTYPE, "");
    std::vector<std::string> frames;
    std::string config_error;
    if (!load_frames(argv[2], frames, config_error)) {
        std::cerr << config_error << '\n';
        return 1;
    }
    std::vector<std::size_t> frame_widths(frames.size());
    for (std::size_t i = 0; i < frames.size(); ++i) {
        if (!get_display_width(frames[i], frame_widths[i])) {
            std::cerr << "Animation frame contains text unsupported by the "
                         "current locale\n";
            return 1;
        }
    }

    if (std::signal(SIGTERM, stop_animation) == SIG_ERR) {
        std::cerr << "Could not register animation shutdown handler\n";
        return 1;
    }
    if (std::signal(SIGINT, stop_animation) == SIG_ERR) {
        std::cerr << "Could not register animation interrupt handler\n";
        return 1;
    }

    pid_t audio_pid = start_audio_player(argv[1]);
    int audio_status = audio_pid > 0 ? 0 : 1;

    const std::size_t frame_count = frames.size();
    std::size_t frame = 0;
    unsigned int hue = 0;
    std::size_t displayed_width = 0;
    bool has_displayed_frame = false;

    while (keep_running) {
        clear_animation_frame(displayed_width);
        const std::uint32_t color = color_for_hue(hue);
        std::cout << "\033[38;2;"
                  << ((color >> 16) & 0xFF) << ';'
                  << ((color >> 8) & 0xFF) << ';'
                  << (color & 0xFF) << 'm'
                  << frames[frame] << "\033[0m" << std::flush;
        has_displayed_frame = true;
        displayed_width = frame_widths[frame];
        frame = (frame + 1) % frame_count;
        hue = (hue + 15) % 360;
        std::this_thread::sleep_for(std::chrono::milliseconds(300));

        if (keep_running && frame == 0) {
            clear_animation_frame(displayed_width);
            displayed_width = 0;
            std::cout << std::flush;
        }

        if (keep_running && frame == 0 && audio_pid > 0) {
            const int stop_status = stop_audio_player(audio_pid);
            audio_pid = -1;
            if (stop_status == 0) {
                audio_pid = start_audio_player(argv[1]);
            } else {
                audio_status = 1;
            }
            if (audio_pid == -1) {
                audio_status = 1;
            }
        }
    }

    if (has_displayed_frame) {
        clear_animation_frame(displayed_width);
        std::cout << '\n' << std::flush;
    }

    if (audio_pid > 0) {
        audio_status = stop_audio_player(audio_pid, shutdown_signal == SIGINT)
            || audio_status;
    } else {
        audio_status = 1;
    }

    return audio_status;
}


