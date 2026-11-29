
import ActivityLog from "../models/ActivityLog.js";

export async function getActivityLogs(req, res) {
  try {
    const {
      search = "",
      action = "",
      entityType = "",
      startDate = "",
      endDate = ""
    } = req.query;

    const filter = {};

    // Vendors can view only their own activity records.
    if (req.user.role === "Vendor") {
      filter.actor = req.user._id;
    }

    if (action && action !== "All") {
      filter.action = action;
    }

    if (entityType && entityType !== "All") {
      filter.entityType = entityType;
    }

    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        filter.createdAt.$gte = new Date(`${startDate}T00:00:00.000Z`);
      }

      if (endDate) {
        filter.createdAt.$lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    let logs = await ActivityLog.find(filter)
      .populate("actor", "name email role")
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();

    // Search across description, action, entity type, ID, and actor details.
    if (search.trim()) {
      const term = search.trim().toLowerCase();

      logs = logs.filter((log) => {
        const searchableText = [
          log.action,
          log.entityType,
          log.entityId,
          log.description,
          log.actor?.name,
          log.actor?.email,
          log.actor?.role
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(term);
      });
    }

    return res.status(200).json({
      success: true,
      count: logs.length,
      activityLogs: logs
    });
  } catch (error) {
    console.error("Get activity logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch activity logs."
    });
  }
}
