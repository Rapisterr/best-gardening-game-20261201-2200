// Mouse and keyboard input: where the pointer is, which plot it hovers, which
// tool the keys pick, and the action queue the main loop drains each frame.
import { TOOLS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_MUTE = 4;
export const ACTION_HELP = 8;

export function createInput(canvas) {
  let actions = 0;
  let mouse = { x: -1, y: -1, inside: false };
  let clicked = null;
  let keyTool = null;
  let keyCrop = null;

  function toLocal(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    mouse = { ...toLocal(event), inside: true };
  });
  canvas.addEventListener('mouseleave', () => {
    mouse = { x: -1, y: -1, inside: false };
  });
  canvas.addEventListener('click', (event) => {
    clicked = toLocal(event);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const tool = Object.values(TOOLS).find((item) => item.key === event.key);
    if (tool) keyTool = tool.id;
    if (event.key === ' ') { actions |= ACTION_CONFIRM; event.preventDefault(); }
    if (event.key === 'Enter') actions |= ACTION_END_DAY;
    if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
    if (event.key === 'h' || event.key === 'H') actions |= ACTION_HELP;
    if (event.key === 'q' || event.key === 'Q') keyCrop = -1;
    if (event.key === 'e' || event.key === 'E') keyCrop = 1;
  });

  return {
    mouse() {
      return mouse;
    },
    takeClick() {
      const point = clicked;
      clicked = null;
      return point;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeTool() {
      const tool = keyTool;
      keyTool = null;
      return tool;
    },
    takeCropStep() {
      const step = keyCrop;
      keyCrop = null;
      return step;
    },
  };
}
