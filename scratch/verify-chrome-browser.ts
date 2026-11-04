import { spawn } from "child_process";

interface ChromeMessage {
  id: number;
  method: string;
  params?: any;
}

export async function runChromeBrowserVerification(adminToken: string) {
  console.log("\n=======================================================");
  console.log("   BROWSER RUNTIME & CONSOLE INSPECTION (CHROME CDP)   ");
  console.log("=======================================================\n");

  const chromeProc = spawn("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", [
    "--remote-debugging-port=9222",
    "--headless=new",
    "--user-data-dir=C:\\Users\\user\\AppData\\Local\\Temp\\chrome-verify-profile",
    "--no-first-run",
    "--disable-gpu",
    "--disable-background-networking",
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const verRes = await fetch("http://127.0.0.1:9222/json/version");
    const verData = await verRes.json();
    console.log(`Connected to Google Chrome: ${verData["Browser"]}`);

    // Create a new tab target
    const newTabRes = await fetch("http://127.0.0.1:9222/json/new", { method: "PUT" });
    const tabData = await newTabRes.json();
    const wsUrl = tabData.webSocketDebuggerUrl;

    const ws = new WebSocket(wsUrl);
    await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));

    let msgId = 1;
    const pending = new Map<number, (res: any) => void>();
    const consoleLogs: Array<{ type: string; text: string }> = [];
    const jsExceptions: any[] = [];
    const networkErrors: Array<{ url: string; status: number; text: string }> = [];

    ws.addEventListener("message", (event) => {
      const data = JSON.parse(event.data.toString());
      if (data.id && pending.has(data.id)) {
        pending.get(data.id)!(data.result);
        pending.delete(data.id);
      }

      if (data.method === "Runtime.consoleAPICalled") {
        const text = data.params.args?.map((a: any) => a.value ?? a.description ?? "").join(" ") || "";
        consoleLogs.push({ type: data.params.type, text });
      } else if (data.method === "Runtime.exceptionThrown") {
        jsExceptions.push(data.params);
      } else if (data.method === "Network.responseReceived") {
        const resp = data.params.response;
        if (resp && resp.status >= 400 && !resp.url.includes("favicon") && !resp.url.includes(".map")) {
          networkErrors.push({ url: resp.url, status: resp.status, text: resp.statusText });
        }
      }
    });

    const send = (method: string, params: any = {}): Promise<any> => {
      const id = msgId++;
      return new Promise((resolve) => {
        pending.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    };

    // Enable domains
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Network.enable");

    // 1. Test /login page
    console.log("\n[Browser CDP] Navigating to http://localhost:3000/login ...");
    await send("Page.navigate", { url: "http://localhost:3000/login" });
    await new Promise(r => setTimeout(r, 3000));

    const loginTitleRes = await send("Runtime.evaluate", { expression: "document.title" });
    const loginTitle = loginTitleRes.result?.value;
    console.log(`Page title on /login: "${loginTitle}"`);

    const hasLoginFormRes = await send("Runtime.evaluate", {
      expression: "Boolean(document.querySelector('form') && document.querySelector('input[type=\"email\"]'))",
    });
    const hasLoginForm = hasLoginFormRes.result?.value;
    console.log(`Login form rendered properly: ${hasLoginForm}`);

    // 2. Set authenticated cookie for Next.js and navigate to /admin
    console.log("\n[Browser CDP] Setting session cookie & navigating to http://localhost:3000/admin ...");
    await send("Network.setCookie", {
      name: "holidayku_session",
      value: adminToken,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    });

    await send("Page.navigate", { url: "http://localhost:3000/admin" });
    await new Promise(r => setTimeout(r, 3000));

    const adminTitleRes = await send("Runtime.evaluate", { expression: "document.title" });
    const adminTitle = adminTitleRes.result?.value;
    console.log(`Page title on /admin: "${adminTitle}"`);

    const hasAdminNavRes = await send("Runtime.evaluate", {
      expression: "Boolean(document.body.innerText.includes('Admin') || document.body.innerText.includes('Ringkasan'))",
    });
    console.log(`Admin dashboard rendered properly: ${hasAdminNavRes.result?.value}`);

    // 3. Navigate to /dashboard
    console.log("\n[Browser CDP] Navigating to http://localhost:3000/dashboard ...");
    await send("Page.navigate", { url: "http://localhost:3000/dashboard" });
    await new Promise(r => setTimeout(r, 3000));

    const dashTitleRes = await send("Runtime.evaluate", { expression: "document.title" });
    console.log(`Page title on /dashboard: "${dashTitleRes.result?.value}"`);

    ws.close();
    chromeProc.kill();

    console.log("\n--- CHROME RUNTIME INSPECTION RESULTS ---");
    console.log(`Uncaught JS Exceptions: ${jsExceptions.length}`);
    if (jsExceptions.length > 0) {
      console.error("Exceptions:", JSON.stringify(jsExceptions, null, 2));
    }
    console.log(`Network HTTP 4xx/5xx Errors: ${networkErrors.length}`);
    if (networkErrors.length > 0) {
      console.warn("Network errors:", networkErrors);
    }
    console.log(`Console Logs captured: ${consoleLogs.length}`);

    return {
      chromeVersion: verData["Browser"],
      jsExceptionsCount: jsExceptions.length,
      networkErrorsCount: networkErrors.length,
      hasLoginForm,
      hasAdminDashboard: hasAdminNavRes.result?.value,
    };
  } catch (err) {
    chromeProc.kill();
    throw err;
  }
}

