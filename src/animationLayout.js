export function getAnimationTravel(animation) {
  return animation.frames.reduce((maximum, frame) => (
	frame.lines.reduce((frameMaximum, line) => {
	  const leadingWhitespace = line.text.length - line.text.trimStart().length;
	  return Math.max(frameMaximum, leadingWhitespace);
	}, maximum)
  ), 0);
}

export function getAnimationLineOffset(text, totalTravel) {
  const leadingWhitespace = text.length - text.trimStart().length;
  return leadingWhitespace - totalTravel / 2;
}
