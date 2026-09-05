"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startSLABreachJob = startSLABreachJob;
const sla_service_1 = require("../services/sla.service");
function startSLABreachJob() {
    const CHECK_INTERVAL = 60 * 1000; // 1 minute
    setInterval(async () => {
        try {
            const breachedResults = await (0, sla_service_1.checkSLABreaches)();
            if (breachedResults.length > 0) {
                console.log(`SLA breach job: ${breachedResults.length} issue(s) breached`);
            }
            const escalatedResults = await (0, sla_service_1.escalateBreachedIssues)();
            if (escalatedResults.length > 0) {
                console.log(`SLA escalation job: ${escalatedResults.length} issue(s) escalated`);
            }
        }
        catch (error) {
            console.error("SLA breach/escalation job error:", error);
        }
    }, CHECK_INTERVAL);
    console.log("SLA breach and escalation job started");
}
