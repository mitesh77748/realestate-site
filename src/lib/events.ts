import { randomUUID } from "node:crypto";
import { jsonList } from "@/lib/store";

/* In-site notifications for members, and the activity log the team sees on the dashboard. */

export type Notice = {
  id: string;
  uid: string;
  text: string;
  href?: string;
  at: string;
  read: boolean;
};
export type Activity = {
  id: string;
  at: string;
  who: string;
  what: string;
  level: "info" | "warn";
};

const notices = jsonList<Notice>("notifications", 5000);
const activity = jsonList<Activity>("activity", 1000);

export async function notify(uid: string, text: string, href?: string) {
  await notices.change((l) => {
    l.unshift({
      id: randomUUID().slice(0, 12),
      uid,
      text,
      href,
      at: new Date().toISOString(),
      read: false,
    });
  });
}

export const noticesFor = async (uid: string) =>
  (await notices.read()).filter((n) => n.uid === uid).slice(0, 100);

export const markRead = (uid: string, id?: string) =>
  notices.change((l) => {
    for (const n of l) if (n.uid === uid && (!id || n.id === id)) n.read = true;
  });

export const dropNotices = (uid: string) =>
  notices.change((l) => {
    for (let i = l.length - 1; i >= 0; i--)
      if (l[i].uid === uid) l.splice(i, 1);
  });

/** One line in the team's activity log, e.g. log("Riya Test", "posted “2 BHK in Powai”"). */
export async function log(
  who: string,
  what: string,
  level: Activity["level"] = "info",
) {
  await activity
    .change((l) => {
      l.unshift({
        id: randomUUID().slice(0, 12),
        at: new Date().toISOString(),
        who,
        what,
        level,
      });
    })
    .catch((e) => console.error("[activity]", e));
}

export const readActivity = () => activity.read();
