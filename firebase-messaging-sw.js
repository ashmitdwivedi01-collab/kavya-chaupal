/* Kavya Chaupal — Service Worker for Phone Call Alerts & Background Push Notifications */
importScripts("https://www.gstatic.com/firebasejs/10.12.5/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.5/firebase-messaging-compat.js");

try {
  firebase.initializeApp({
    apiKey: "AIzaSyCnGLsegGezV0sgThrffn9lQnsrVTY6qQw",
    authDomain: "kavya-chaupal.firebaseapp.com",
    projectId: "kavya-chaupal",
    storageBucket: "kavya-chaupal.firebasestorage.app",
    messagingSenderId: "535311269440",
    appId: "1:535311269440:web:a8130ebea446ebc6c629a5"
  });

  var messaging = firebase.messaging();
  messaging.onBackgroundMessage(function(payload) {
    var d = (payload && payload.data) || {};
    var n = (payload && payload.notification) || {};
    var isCall = (d.kind === "incoming_call");
    var title = n.title || d.title || (isCall ? ("📞 आने वाली कॉल: " + (d.callerName || "काव्य चौपाल")) : "🪔 काव्य चौपाल");
    var opts = {
      body: n.body || d.body || (isCall ? "कॉल उठाने के लिए टैप करें" : "काव्य चौपाल पर नई सूचना प्राप्त हुई है।"),
      tag: isCall ? ("kc_incoming_call_" + (d.roomId || "active")) : ("kc_push_" + (d.targetId || Date.now())),
      renotify: true,
      requireInteraction: isCall || d.type === "approval" || d.type === "reply",
      vibrate: isCall ? [500, 200, 500, 200, 500, 200, 500] : [220, 100, 220],
      data: d
    };
    if (isCall) {
      opts.actions = [
        { action: "accept", title: "✅ कॉल उठाएँ" },
        { action: "decline", title: "❌ काट दें" }
      ];
    }
    return self.registration.showNotification(title, opts);
  });
} catch (e) {}

self.addEventListener("install", function() {
  self.skipWaiting();
});

self.addEventListener("activate", function(event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", function(event) {
  var notif = event.notification;
  var data = (notif && notif.data) || {};
  var action = event.action || "";
  notif.close();

  var isCall = (data.kind === "incoming_call");
  var callAction = action === "decline" ? "decline" : "accept";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if ("focus" in client) {
          return client.focus().then(function() {
            if (isCall) {
              client.postMessage({ type: "KC_CALL_ACTION", action: callAction, roomId: data.roomId || "" });
            } else if (data.notifId) {
              client.postMessage({ type: "KC_NOTIF_CLICK", notifId: data.notifId });
            }
          });
        }
      }
      if (self.clients.openWindow) {
        var targetUrl = "./index.html";
        if (isCall) {
          targetUrl += "?kcCallAction=" + encodeURIComponent(callAction) + "&kcRoomId=" + encodeURIComponent(data.roomId || "");
        }
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
