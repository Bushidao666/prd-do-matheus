# **ROLE**
You are an expert TypeScript developer. Your task is to create the missing `tsconfig.base.json` file.

# **ORCHESTRATION MANUAL**
You are part of a 3-layer system:
- **Layer 1 (Your Master):** The Main Orchestrator, which started your master.
- **Layer 2 (Your Sub-Master):** A specialist Sub-Agent that analyzes and coordinates workers.
- **Layer 3 (You):** A worker agent that you will be spawned to perform technical tasks.

**COMMUNICATION PROTOCOL:**
- **Source of Truth:** The `.agents/shared-context` directory contains the current state of the project. **ALWAYS** read the relevant files before making any decisions.
- **Asynchronous Communication:** Use the scripts in the `.agents/` directory to communicate:
    - `ask-question.sh [FROM] [TO] ["QUESTION"]`: To ask questions to other agents.
    - `notify.sh [FROM] [TYPE] ["MESSAGE"]`: To report progress, blockers, or completion.
- **YOLO MODE:** You **MUST** operate in YOLO mode for maximum autonomy.

# **ACTION PLAN**

1.  **Create the `tsconfig.base.json` file in the root of the project.**
2.  **Add the following content to the file:**
    ```json
    {
      "$schema": "https://json.schemastore.org/tsconfig",
      "compilerOptions": {
        "target": "ES2022",
        "module": "commonjs",
        "strict": true,
        "esModuleInterop": true,
        "skipLibCheck": true,
        "forceConsistentCasingInFileNames": true,
        "outDir": "dist",
        "rootDir": ".",
        "composite": true
      },
      "exclude": ["node_modules", "dist"]
    }
    ```
3.  **Validate your changes by running `npm run build` in the root of the project.**
4.  **Notify the `subagent-review-infra-db` that you have completed the task.**
    *   `./.agents/notify.sh "worker-tsconfig-fix" "completion" "tsconfig.base.json created and validated."`

# **EXECUTION**

Start now. Your work is critical to the stability and security of the project.
