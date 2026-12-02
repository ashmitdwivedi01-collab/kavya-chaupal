/* Optional Firebase Cloud Function (Node.js) — Deploy once to wake 100% closed phones via FCM!
   Listens to `kavya_chaupal_data/push_outbox/items/{itemId}` and sends high-priority FCM push
   to every target member's saved token in `kavya_chaupal_data/push_tokens/items/*`. */
const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();

exports.dispatchKavyaChaupalPush = functions.firestore
  .document("kavya_chaupal_data/push_outbox/items/{itemId}")
  .onCreate(async (snap) => {
    const data = snap.data() || {};
    const targets = Array.isArray(data.targets) ? data.targets : [];
    if (!targets.length) return null;

    const tokens = [];
    for (const em of targets) {
      const docId = "tok_" + String(em).toLowerCase().trim().replace(/[^a-zA-Z0-9_@.-]/g, "_");
      const tSnap = await admin.firestore()
        .collection("kavya_chaupal_data").doc("push_tokens").collection("items").doc(docId).get();
      if (tSnap.exists && tSnap.data().token) tokens.push(tSnap.data().token);
    }
    if (!tokens.length) return null;

    const message = {
      tokens,
      notification: { title: data.title || "काव्य चौपाल", body: data.body || "" },
      data: {
        kind: String(data.kind || "notification"),
        roomId: String(data.roomId || ""),
        callerName: String(data.callerName || ""),
        callType: String(data.callType || ""),
        type: String(data.type || "info"),
        targetId: String(data.targetId || "")
      },
      android: { priority: "high" },
      webpush: { headers: { Urgency: "high", TTL: "60" } }
    };

    const res = await admin.messaging().sendEachForMulticast(message);
    await snap.ref.update({ status: "sent", successCount: res.successCount, sentAt: Date.now() });
    return res;
  });
