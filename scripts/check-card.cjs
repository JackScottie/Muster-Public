// Optional end-to-end check. Run with Playwright and Google Chrome installed.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { once } = require("node:events");

(async () => {
  const { createApp } = await import("../server.mjs");
  const browser = await chromium.launch({channel:"chrome"});
  const server = createApp().listen(0,"127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/";
  try {
    for (const [width,height] of [[1366,820], [390,844], [320,568], [820,410]]) {
      const touch = width < 1000;
      const page = await browser.newPage({viewport:{width,height}, hasTouch:touch, isMobile:touch, reducedMotion:"reduce"});
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("response", response => { if (response.status() >= 400) errors.push(response.url()); });
      page.setDefaultTimeout(15000);
      const current = () => new URL(page.url()).hash.slice(1);
      const verify = async id => {
        await page.waitForFunction(id => document.querySelector("#study-image").src.includes("/"+id+"."),id);
        await page.locator("#study-image").evaluate(img => img.decode());
        assert.equal(current(),id);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      };
      await page.goto(base + "#army-ihwcu");
      await verify("army-ihwcu");
      await page.click("#explore-history");
      await verify("history-army-ucp");
      await page.click("#uniform-previous");
      await verify("history-army-desert-three");
      await page.click("#back-today");
      await verify("army-ihwcu");
      await page.click("#details");
      await page.keyboard.press("ArrowRight");
      assert.equal(current(),"army-ihwcu");
      await page.keyboard.press("Escape");
      assert.ok(await page.locator("#details:focus").count());
      await page.click("#browse");
      const grid = page.locator("#uniforms .card");
      for (const [filter,count] of Object.entries({all:208,military:103,special:21,history:75,public:30})) {
        await page.click('[data-filter="'+filter+'"]');
        assert.equal(await grid.count(), count);
      }
      await page.click('[data-filter="all"]');
      assert.ok((await grid.first().boundingBox()).height > 160);
      await page.check("#has-film");
      assert.equal(await grid.count(),75);
      await page.fill("#search","no matching portrait");
      assert.ok(await page.isDisabled("#shuffle"));
      await page.click("#reset-search");
      await page.selectOption("#gallery-branch","navy");
      await page.selectOption("#uniform-category","Dress");
      await page.click('[data-filter="military"]');
      const ids = await grid.evaluateAll(nodes => nodes.map(n => n.dataset.id));
      assert.ok(ids.length >= 3);
      await grid.first().click();
      await verify(ids[0]);
      await page.keyboard.press("ArrowLeft");
      await verify(ids.at(-1));
      await page.click("#uniform-next");
      await verify(ids[0]);
      if (touch) {
        const session = await page.context().newCDPSession(page);
        const {x,y,width:w,height:h} = await page.locator("#study-image").boundingBox();
        const send = (type,frac) => session.send("Input.dispatchTouchEvent",{type,touchPoints:
          type === "touchEnd" ? [] : [{x:x+frac*w,y:y+h*.55}]});
        await send("touchStart",.8);
        // Send a deliberate swipe over multiple animation frames.
        for (const frac of [.7,.55,.4,.29,.22,.2]) {
          await page.waitForTimeout(45);
          await send("touchMove",frac);
        }
        await page.waitForTimeout(90);
        await send("touchEnd");
        await verify(ids[1]);
        await page.tap("#uniform-previous");
        await verify(ids[0]);
      }
      await page.click("#browse");
      assert.equal(await grid.count(),ids.length);
      await page.click("#reset-search");
      await page.fill("#search","working blue 1980");
      await page.keyboard.press("Enter");
      await verify("history-cg-1980-working");
      await page.click("#back-today");
      await verify("cg-odu");
      await page.selectOption("#branch-wheel","noaa");
      await verify("noaa-sdb");
      await page.goto(base+"#history-marines-1859-blue");
      await verify("history-marines-1859-blue");
      await page.click("#back-today");
      await verify("usmc-blues");
      await page.click("#details");
      await page.click("#inspect-model");
      await page.locator("#study-model").waitFor({state:"visible"});
      await page.click("#close-model");
      await verify("usmc-blues");
      await page.goto(base+"?demo=1");
      await verify("army-agsu");
      assert.ok(await page.isHidden("#browse"));
      assert.deepEqual(errors,[]);
      console.log(width,height,"passed");
      await page.close();
    }
  } finally {
    server.closeAllConnections();
    server.close();
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
