// A worked example of TAKE_OVER followed by RETURN_TO_AI for the same draft.
const byId = (id) => document.getElementById(id);
const assistant = byId("avatar").getAttribute("d");
const fields = ["speaker", "message", "status", "detail", "action"];
const steps = [
	{
		...Object.fromEntries(fields.map((id) => [id, byId(id).textContent])),
		symbol: byId("symbol").getAttribute("d"),
		avatar: assistant,
	},
	{
		speaker: "Staff member",
		message: "I can help. What size do you need?",
		status: "AI draft blocked",
		detail: "Only the staff reply reaches the shopper.",
		action: "Resume AI",
		symbol: "M5 5l14 14",
		avatar: "M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM4 21a8 7 0 0 1 16 0",
	},
	{
		speaker: "AI assistant",
		message: "Waiting for the next question…",
		status: "Old draft still blocked",
		detail: "Only a new AI reply can go through.",
		action: "Replay",
		symbol: "M7 12l3 3 7-7",
		avatar: assistant,
	},
];

let current = 0;
function show(index) {
	current = index;
	const scene = steps[index];
	for (const id of fields) byId(id).textContent = scene[id];
	byId("symbol").setAttribute("d", scene.symbol);
	byId("avatar").setAttribute("d", scene.avatar);
	byId("step").textContent = String(index + 1);
	document.querySelectorAll(".steps i").forEach((line, position) => {
		line.classList.toggle("active", position === index);
	});
	byId("message").classList.toggle("typing", index === 0);
}

byId("advance").addEventListener("click", () =>
	show((current + 1) % steps.length),
);
byId("restart").addEventListener("click", () => show(0));
show(0);
byId("restart").hidden = false;
document.querySelector(".actions").hidden = false;
