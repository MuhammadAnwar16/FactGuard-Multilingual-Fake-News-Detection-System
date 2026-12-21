const SECTIONS = [
  [
    "What is stored",
    "Each claim you check is saved on the server with its result and the time, so that your history works. If you sign in, it is linked to your account id. If you do not, it is linked to a random id kept in this browser. Deleting a check in History removes it from the database.",
  ],
  [
    "What leaves the server",
    "The claim, or key words from it, is sent as a search query to Wikipedia and to web search engines through the ddgs library. If the server has it switched on, it is also sent to Google Fact Check Tools. These services see the server's address, not yours. Do not enter personal or confidential information.",
  ],
  [
    "Files and photos",
    "Text is read from files inside your browser and the files are not uploaded. The first time you read a photo, your browser downloads language data from a public file host.",
  ],
  [
    "Sign-in",
    "Where sign-in is available it is handled by Google Firebase, which stores your email address. FactGuard never receives your password.",
  ],
  ["Tracking", "FactGuard has no analytics, advertising or tracking cookies."],
];

export default function Privacy() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl">Privacy</h1>
      {SECTIONS.map(([title, text]) => (
        <section key={title} className="mt-8">
          <h2 className="text-xl">{title}</h2>
          <p className="mt-2 leading-relaxed">{text}</p>
        </section>
      ))}
    </div>
  );
}
