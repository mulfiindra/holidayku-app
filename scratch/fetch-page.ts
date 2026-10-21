async function run() {
  const res = await fetch("http://localhost:3000/member-trip/MEM-WQT7FM");
  console.log("Status:", res.status);
  const text = await res.text();
  console.log(text.substring(0, 2000));
}
run();
