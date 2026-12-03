(() => {
  const endpoint =
    "https://wfltemrsdxuwlbgnrjcm.supabase.co/functions/v1/speckhod-demo-order";
  // This project-scoped anon key is public. The database only exposes synthetic rows.
  const anonKey =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndmbHRlbXJzZHh1d2xiZ25yamNtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwNDk5OTEsImV4cCI6MjExMTYyNTk5MX0.Z5XaN9EViujIrpKhb02DE_jH6mt5dHzi7yNNcrIYv3A";
  const form = document.querySelector("#test-order");
  const scenario = document.querySelector("#scenario");
  const phone = document.querySelector("#demo-phone");
  const status = document.querySelector("#test-status");
  const submit = form.querySelector("button");
  let pending;

  function show(message, state) {
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = false;
  }

  scenario.addEventListener("change", () => {
    phone.textContent =
      scenario.value === "tow_car" ? "+1 202 555-0134" : "+1 202 555-0135";
    status.hidden = true;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    if (!pending || pending.scenario !== scenario.value) {
      pending = { requestId: crypto.randomUUID(), scenario: scenario.value };
    }
    submit.disabled = true;
    scenario.disabled = true;
    form.setAttribute("aria-busy", "true");
    show("Отправляем тестовую заявку…", "loading");

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
          Authorization: "Bearer " + anonKey,
        },
        body: JSON.stringify(pending),
        signal: AbortSignal.timeout(12_000),
      });
      const data = await response.json();
      if (response.ok && data.id === pending.requestId) {
        show(
          "Тестовая заявка принята. ID " +
            data.id +
            ". Проверь тестовую книгу Excel после обновления.",
          "success",
        );
        pending = undefined;
      } else if (data.error === "try_later") {
        show("Слишком много тестов подряд. Повтори через минуту.", "error");
      } else if (data.error === "demo_full") {
        show("Тестовая книга достигла лимита заявок.", "error");
      } else {
        if (data.error === "request_conflict") pending = undefined;
        show("Отправка пока недоступна. Попробуй ещё раз.", "error");
      }
    } catch {
      show("Связь прервалась. Повтори отправку.", "error");
    } finally {
      submit.disabled = false;
      scenario.disabled = false;
      form.removeAttribute("aria-busy");
    }
  });
})();
