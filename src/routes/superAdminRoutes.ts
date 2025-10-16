import express from "express";
import { auth } from "@/middleware/auth";
import SuperAdmin from "@/controllers/superAdminController";

const router = express.Router();

// check admin or superadmin
router.post("/check-admin", auth, SuperAdmin.checkAdmin);

// users page
router.get("/get-all-users", auth, SuperAdmin.getAllUsers);
router.post("/edit-user", auth, SuperAdmin.editUser);
router.delete("/delete-user", auth, SuperAdmin.deleteUser);

// events page
router.get("/get-all-events", auth, SuperAdmin.getAllEvents);

router.patch("/update-event-status/:id", auth, SuperAdmin.updateEventStatus);

// settings page
router.get("/general-setting/:id", auth, SuperAdmin.getGeneralSettings);
router.patch(
  "/update-general-setting/:id",
  auth,
  SuperAdmin.updateGeneralSettings
);
router.get("/security-setting", SuperAdmin.getSecuritySetting);
router.patch(
  "/update-security-setting",
  auth,
  SuperAdmin.updateSecuritySetting
);
router.get(
  "/notification-setting/:id",
  auth,
  SuperAdmin.getNotificationSetting
);
router.patch(
  "/update-notification-setting/:id",
  auth,
  SuperAdmin.updateNotificationSetting
);

// subscription
router.get("/get-subscription-plan", auth, SuperAdmin.getAllSubscriptions);
router.post("/create-subscription-plan", auth, SuperAdmin.createSubscription);
router.patch(
  "/update-subscription-plan/:id",
  auth,
  SuperAdmin.updateSubscription
);
router.delete(
  "/delete-subscription-plan/:id",
  auth,
  SuperAdmin.deleteSubscription
);
router.get("/access-modules", auth, SuperAdmin.accessModules);

// integration settings
router.get(
  "/integration-settings",

  SuperAdmin.getIntegrationSettings
);
router.put("/integration-settings", auth, SuperAdmin.updateIntegrationSettings);
router.post("/test-email-connection", auth, SuperAdmin.testEmailConnection);

// analytics
router.post("/analytics", auth, SuperAdmin.getAnalyticsData);

export default router;
