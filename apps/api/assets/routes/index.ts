import { Hono } from "hono";

import upload from "./upload";
import list from "./list";
import get from "./get";
import download from "./download";
import remove from "./delete";
import reconcile from "./reconcile";
import dashboardUpload from "./dashboard-upload";
import dashboardList from "./dashboard-list";
import dashboardGet from "./dashboard-get";
import dashboardDownload from "./dashboard-download";
import dashboardDelete from "./dashboard-delete";

const assets = new Hono();

assets.route("/", upload);
assets.route("/", list);
assets.route("/", get);
assets.route("/", download);
assets.route("/", remove);
assets.route("/", reconcile);
assets.route("/", dashboardUpload);
assets.route("/", dashboardList);
assets.route("/", dashboardGet);
assets.route("/", dashboardDownload);
assets.route("/", dashboardDelete);

export default assets;