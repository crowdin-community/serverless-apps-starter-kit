import { Scope } from "@crowdin/app-project-module";
import { type CrowdinCloudflareEnv, createCloudflareWorker } from "@crowdin/app-project-module/cloudflare";

interface Env extends CrowdinCloudflareEnv {
  APP_IDENTIFIER: string;
}

// The settings page of the engine. The SDK draws the form from this schema and saves what the person enters.
// The sample engine below does not read these settings.
const settingsPage = {
  formSchema: {
    title: "Engine settings",
    type: "object",
    required: ["apiKey"],
    properties: {
      apiKey: { type: "string", title: "API key" },
      endpoint: { type: "string", title: "API endpoint", default: "https://api.example.com/translate" },
    },
  },
  formUiSchema: {
    apiKey: { "ui:widget": "password", "ui:help": "The key of your translation service." },
    "ui:submitButtonOptions": { submitText: "Save" },
  },
};

export default createCloudflareWorker<Env>((env) => ({
  name: "__APP_NAME__",
  identifier: env.APP_IDENTIFIER,
  description: "A sample machine translation engine",
  clientId: env.CROWDIN_CLIENT_ID,
  clientSecret: env.CROWDIN_CLIENT_SECRET,
  // Keep this a plain list of Scope values: the build reads it from this file. Narrow it to what the code calls.
  scopes: [Scope.PROJECTS],
  // A sample engine: every string comes back with the target language in front, as in "[uk] Hello".
  // A real engine calls its translation service here and returns one translation for each string, in the same order.
  // Every string is plain text, because the module does not set `withContext`.
  customMT: [
    {
      translate: async ({ target, strings }) => strings.map((string) => `[${target}] ${string as string}`),
    },
  ],
  // The settings page: in the Resources of a profile on crowdin.com, and in the organization menu on Crowdin Enterprise.
  profileResourcesMenu: [settingsPage],
  organizationMenu: [settingsPage],
}));
