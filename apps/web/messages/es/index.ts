// One JSON file per namespace; each work stream owns its namespaces (see apps/web/README.md).
import common from "./common.json";
import nav from "./nav.json";
import footer from "./footer.json";
import pages from "./pages.json";
import ui from "./ui.json";

const messages = { common, nav, footer, pages, ui };
export default messages;
