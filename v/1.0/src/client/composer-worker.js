// Writes a piece of the score off to one side, so that the game does not stop while it is made.
import { compose } from './composer.js';

onmessage = ({ data }) => {
  const { left, right } = compose(data);
  const l = left.slice(), r = right.slice();
  postMessage({ name: data, left: l, right: r }, [l.buffer, r.buffer]);
};
