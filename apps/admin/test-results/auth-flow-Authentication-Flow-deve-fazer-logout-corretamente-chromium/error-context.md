# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e4]:
    - generic [ref=e5]:
      - heading "Bem-vindo novamente" [level=1] [ref=e6]
      - paragraph [ref=e7]: Utilize suas credenciais administrativas para acessar o painel.
    - generic [ref=e8]:
      - generic [ref=e9]:
        - text: E-mail
        - textbox "E-mail" [ref=e10]:
          - /placeholder: admin@empresa.com
          - text: admin@example.com
      - generic [ref=e11]:
        - text: Senha
        - textbox "Senha" [ref=e12]: admin123456
      - button "Entrar" [ref=e13] [cursor=pointer]
    - paragraph [ref=e14]:
      - text: Precisa de acesso?
      - link "Fale com o time de operações" [ref=e15] [cursor=pointer]:
        - /url: /contato
  - region "Notifications alt+T"
  - alert [ref=e16]
```