import ActivityLog from "../models/ActivityLog.js";
import Notification from "../models/Notification.js";

export async function recordEvent({
  actorId,
  action,
  entityType,
  entityId,
  description,
  metadata = {},
  recipients = [],
  notificationType,
  notificationTitle,
  notificationMessage
}) {
  // Save audit activity
  const activity = await ActivityLog.create({
    actor: actorId,
    action,
    entityType,
    entityId,
    description,
    metadata
  });

  // Remove duplicate or empty recipient IDs
  const uniqueRecipients = [
    ...new Set(
      recipients
        .filter(Boolean)
        .map(id => String(id))
    )
  ];

  // Create notifications for relevant users
  if (
    uniqueRecipients.length > 0 &&
    notificationType &&
    notificationTitle &&
    notificationMessage
  ) {
    await Notification.insertMany(
      uniqueRecipients.map(recipient => ({
        recipient,
        type: notificationType,
        title: notificationTitle,
        message: notificationMessage,
        relatedModel: entityType,
        relatedId: entityId
      }))
    );
  }

  return activity;
}