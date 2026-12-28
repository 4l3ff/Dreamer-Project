# Versões do Dreamer

O arquivo `frontend/src/appVersion.json` define a versão exibida no Sobre o App e a versão Android. O Gradle lê esse arquivo ao compilar. Mantenha também a versão em `frontend/package.json` e `frontend/package-lock.json` sincronizada.

As mídias podem ser colocadas em `frontend/public/exercises/exercisesdb` ou em `frontend/build/exercises/exercisesdb`. Antes de iniciar ou compilar, os arquivos da segunda pasta são copiados para a primeira sem apagar ou substituir originais. A compilação web usa `frontend/dist-web` e preserva `frontend/build`.

## Ao publicar uma atualização

1. Avalie o impacto usando versionamento semântico. Aumente PATCH para correções, MINOR para funcionalidades compatíveis e MAJOR para mudanças incompatíveis.
2. Atualize `version` e incremente `androidVersionCode` para cada nova distribuição Android. O código deve crescer em relação ao último APK distribuído.
3. Atualize a versão do pacote e do lockfile.
4. Registre as mudanças em `CHANGELOG.md`, com data, versão e itens relevantes.
5. Confira o Sobre o App, compile o frontend, sincronize o Capacitor e compile o Android. Valide backup e notificações em um aparelho físico.

Alterações internas sem nova distribuição podem permanecer em uma seção `Não publicado` do changelog até a próxima versão.

Para testes paralelos no Android, a variante `deviceTest` usa o nome Dreamer Teste e um identificador próprio. Gere-a com `gradlew assembleDeviceTest` após sincronizar o Capacitor.
