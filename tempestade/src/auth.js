import { client, CloudSlot } from "./cloud.js";

export function login(onSuccess, show, close, register = false) {
  if (!client) {
    show(
      "Modo local",
      "O servidor ainda não está configurado. Você pode jogar como visitante e exportar a aventura.",
      [["Voltar"]],
    );
    return;
  }
  show(register ? "Criar conta" : "Entrar no Lúmen", "", [], true);
  const form = document.createElement("form");
  form.innerHTML =
    '<label>E-mail<input name="email" type="email" autocomplete="email" required maxlength="254"></label><label>Senha<input name="password" type="password" minlength="8" maxlength="128" required></label><small>Use pelo menos 8 caracteres. A sessão termina ao recarregar ou fechar a página.</small><span role="alert"></span><button class="primary" type="submit"></button><button type="button" class="switch"></button><button type="button" class="back">Voltar</button>';
  const submit = form.querySelector("[type=submit]"),
    toggle = form.querySelector(".switch"),
    alert = form.querySelector("[role=alert]");
  const pass = form.elements.password;
  pass.autocomplete = register ? "new-password" : "current-password";
  toggle.textContent = register ? "Já tenho conta" : "Criar conta";
  submit.textContent = register ? "Cadastrar" : "Entrar";
  toggle.onclick = () => login(onSuccess, show, close, !register);
  form.querySelector(".back").onclick = close;
  document.getElementById("content").append(form);
  form.elements.email.focus();
  form.onsubmit = async (event) => {
    event.preventDefault();
    const credentials = {
      email: form.elements.email.value.trim(),
      password: pass.value,
    };
    alert.textContent = "Conectando…";
    for (const b of form.querySelectorAll("button")) b.disabled = true;
    try {
      const { data, error } = register
        ? await client.auth.signUp(credentials)
        : await client.auth.signInWithPassword(credentials);
      if (error) {
        alert.textContent =
          error.status === 429
            ? "Muitas tentativas. Aguarde um pouco."
            : register
              ? "Confira o endereço de e-mail e a senha. Cadastro indisponível."
              : "Confira os dados e a confirmação do e-mail.";
        return;
      }
      pass.value = "";
      if (!data.session) {
        close();
        show(
          "Confira o e-mail",
          "Se receber uma mensagem de confirmação, abra o link e volte ao jogo para entrar.",
          [
            ["Entrar", () => login(onSuccess, show, close), "primary"],
            ["Voltar"],
          ],
        );
        return;
      }
      const slot = new CloudSlot(client, data.user);
      const remote = await slot.load();
      close();
      onSuccess(slot, remote);
    } catch {
      alert.textContent =
        "Não foi possível acessar o progresso. Verifique a conexão e tente novamente.";
    } finally {
      for (const b of form.querySelectorAll("button")) b.disabled = false;
    }
  };
}
