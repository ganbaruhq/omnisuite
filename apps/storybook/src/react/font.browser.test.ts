import { expect, it } from "vite-plus/test";
import "../styles.css";

// Two files can render at different heights, so "ờ" would come out shorter than "o".
it("draws plain and Vietnamese letters from one font file", async () => {
  const text = document.body.appendChild(document.createElement("p"));
  text.textContent = "o ơ ờ a ă ạ u ư ừ d đ";
  const used = () =>
    [...document.fonts].filter(({ status }) => status !== "unloaded").map(({ status }) => status);
  await expect.poll(used).toEqual(["loaded"]);
});
