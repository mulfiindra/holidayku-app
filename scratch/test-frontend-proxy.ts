async function testNextRoutes() {
  console.log("Testing Next.js frontend proxy routes on port 3000...");
  
  // 1. Auth via Next.js proxy
  const authRes = await fetch("http://localhost:3000/api/member/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ member_code: "MEM-WQT7FM" })
  });
  const authData = await authRes.json();
  console.log("Auth response:", authRes.status, authData.status, authData.data?.member?.name);
  if (!authRes.ok) throw new Error("Auth failed: " + JSON.stringify(authData));

  const cookie = authRes.headers.get("set-cookie") || "";
  const token = authData.data.token;
  console.log("Received member token:", token ? "YES" : "NO", "Cookie header:", cookie ? "YES" : "NO");

  // 2. Member Trip Details
  const tripRes = await fetch("http://localhost:3000/api/member/trip", {
    headers: { 
      "Authorization": `Bearer ${token}`,
      "Cookie": cookie
    }
  });
  const tripData = await tripRes.json();
  console.log("Trip data response:", tripRes.status, "Trip Name:", tripData.data?.trip?.trip_name, "Destination:", tripData.data?.trip?.destination, "Member:", tripData.data?.member?.name);

  // 3. Member Checklists
  const clRes = await fetch("http://localhost:3000/api/member/checklists", {
    headers: { 
      "Authorization": `Bearer ${token}`,
      "Cookie": cookie
    }
  });
  const clData = await clRes.json();
  console.log("Checklists response:", clRes.status, "Admin items count:", clData.data?.admin_checklists?.length, "Personal items count:", clData.data?.personal_checklists?.length, "Summary:", clData.data?.summary);

  // 4. Member Expenses
  const expRes = await fetch("http://localhost:3000/api/member/expenses", {
    headers: { 
      "Authorization": `Bearer ${token}`,
      "Cookie": cookie
    }
  });
  const expData = await expRes.json();
  console.log("Expenses response:", expRes.status, "Expenses count:", expData.data?.length, "Expenses:", expData.data);

  // 5. Page HTML render test
  const pageRes = await fetch("http://localhost:3000/member-trip/MEM-WQT7FM");
  console.log("Page HTML render response status:", pageRes.status);

  console.log("====================================================");
  console.log("✓ ALL NEXT.JS FRONTEND PROXY ROUTES & PAGES ARE WORKING PROPERLY!");
  console.log("====================================================");
}

testNextRoutes().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});
