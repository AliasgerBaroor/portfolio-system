import { Hono } from "hono";

import create from "./create";
import list from "./list";
import lifecycle from "./lifecycle";

const contentModel = new Hono();

contentModel.route("/", create);
contentModel.route("/", list);
contentModel.route("/", lifecycle);

export default contentModel;