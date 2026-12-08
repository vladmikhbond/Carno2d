import Space from './model/Space.js';
import View from './view/View.js';
import Controller from './controller/Controller.js';
import { getParams } from "./controller/params.js";

const ps = getParams("sizeParams");

const space = new Space(ps.w, ps.h);
const view = new View(space);
export const controller = new Controller(space, view);
export const KEY_PREFIX = "carno2d.";

