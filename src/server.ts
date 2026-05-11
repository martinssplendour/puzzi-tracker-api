import "dotenv/config";
import { config } from "./config/index.js";
import { createApp } from "./app.js";
import { companionService } from "./modules/companion/service.js";

const app = createApp();
companionService.startScheduler();
companionService.runReminderSweep();

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on http://localhost:${config.port} (${config.env})`);
});
