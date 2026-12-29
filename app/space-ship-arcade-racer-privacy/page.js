export const metadata = {
  title: "Privacy Policy - Space Ship Arcade Racer",
  description:
    "Privacy Policy for Space Ship Arcade Racer. The game does not collect, store, or transmit personal data. Progress is saved locally on your device.",
};

export default function SpaceShipArcadeRacerPrivacyPolicy() {
  return (
    <main
      style={{
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif",
        lineHeight: 1.6,
        maxWidth: "800px",
        margin: "0 auto",
        padding: "20px",
        color: "#333",
      }}
    >
      <h1
        style={{
          color: "#0ea5e9",
          borderBottom: "3px solid #0ea5e9",
          paddingBottom: "10px",
        }}
      >
        Privacy Policy for Space Ship Arcade Racer
      </h1>

      <p
        style={{
          color: "#666",
          fontStyle: "italic",
          marginBottom: "30px",
        }}
      >
        Last Updated: September 14, 2026
      </p>

      <section style={{ marginBottom: "25px" }}>
        <h2 style={{ color: "#555", marginTop: "30px" }}>Introduction</h2>
        <p>
          This Privacy Policy describes how Space Ship Arcade Racer (&quot;we&quot;,
          &quot;our&quot;, or &quot;the App&quot;), developed by Trejo Consulting Systems
          LLC, handles information when you use our iOS game. We are committed
          to protecting your privacy and being transparent about our data
          practices.
        </p>
      </section>

      <section style={{ marginBottom: "25px" }}>
        <h2 style={{ color: "#555", marginTop: "30px" }}>Data Collection</h2>
        <div
          style={{
            backgroundColor: "#ecfeff",
            padding: "15px",
            borderLeft: "4px solid #0ea5e9",
            margin: "20px 0",
          }}
        >
          <strong>
            Space Ship Arcade Racer does NOT collect, store, or transmit any
            personal data to external servers.
          </strong>
        </div>
        <p>Specifically, we do NOT:</p>
        <ul style={{ paddingLeft: "20px" }}>
          <li>Create user accounts or require sign-in</li>
          <li>Collect your name, email, location, or contact information</li>
          <li>Use analytics, advertising, or tracking SDKs</li>
          <li>Share data with third parties</li>
          <li>Transmit gameplay data off your device</li>
        </ul>
      </section>

      <section style={{ marginBottom: "25px" }}>
        <h2 style={{ color: "#555", marginTop: "30px" }}>Local Storage</h2>
        <p>
          The App stores the following information only on your device using
          Apple&apos;s local storage (UserDefaults):
        </p>
        <ul style={{ paddingLeft: "20px" }}>
          <li>Coin balance and Hangar Store upgrades</li>
          <li>Unlocked levels and high scores</li>
        </ul>
        <p>
          This data never leaves your device. You can remove it by deleting the
          App.
        </p>
      </section>

      <section style={{ marginBottom: "25px" }}>
        <h2 style={{ color: "#555", marginTop: "30px" }}>
          Third-Party Services
        </h2>
        <p>
          The App does not integrate third-party analytics, advertising,
          crash-reporting, or social network services.
        </p>
      </section>

      <section style={{ marginBottom: "25px" }}>
        <h2 style={{ color: "#555", marginTop: "30px" }}>
          Children&apos;s Privacy
        </h2>
        <p>
          The App does not knowingly collect personal information from children.
          Because we do not collect personal data, there is no children&apos;s
          data for us to process.
        </p>
      </section>

      <section style={{ marginBottom: "25px" }}>
        <h2 style={{ color: "#555", marginTop: "30px" }}>
          Changes to This Privacy Policy
        </h2>
        <p>
          We may update this Privacy Policy from time to time. Changes will be
          posted on this page with an updated &quot;Last Updated&quot; date.
        </p>
      </section>

      <section style={{ marginBottom: "25px" }}>
        <h2 style={{ color: "#555", marginTop: "30px" }}>Contact</h2>
        <p>
          If you have questions about this Privacy Policy, contact us at{" "}
          <a href="mailto:contact@moisestrejo.com">contact@moisestrejo.com</a>.
        </p>
      </section>

      <section style={{ marginBottom: "25px" }}>
        <h2 style={{ color: "#555", marginTop: "30px" }}>Summary</h2>
        <div
          style={{
            backgroundColor: "#ecfeff",
            padding: "15px",
            borderLeft: "4px solid #0ea5e9",
            margin: "20px 0",
          }}
        >
          <p>
            <strong>In summary:</strong> Space Ship Arcade Racer is an offline
            arcade game. Game progress is saved only on your device. We do not
            collect, sell, or share personal information.
          </p>
        </div>
      </section>
    </main>
  );
}
