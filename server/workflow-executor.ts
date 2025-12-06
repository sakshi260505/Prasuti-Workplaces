import { exec } from "child_process";
import { promisify } from "util";
import type { IStorage } from "./storage";
import type { WorkflowExecution, WorkflowTask, TaskExecution } from "@shared/schema";

const execAsync = promisify(exec);

export class WorkflowExecutor {
  constructor(private storage: IStorage) {}

  async executeWorkflow(workflowId: string, executionId: string): Promise<void> {
    try {
      await this.storage.updateWorkflowExecution(executionId, {
        status: "running",
        startedAt: new Date(),
      });

      const workflow = await this.storage.getWorkflow(workflowId);
      if (!workflow) {
        throw new Error("Workflow not found");
      }

      const tasks = await this.storage.getWorkflowTasks(workflowId);
      const sortedTasks = [...tasks].sort((a, b) => a.position - b.position);

      if (workflow.mode === "sequential") {
        for (const task of sortedTasks) {
          await this.executeTask(executionId, task);
        }
      } else {
        const results = await Promise.allSettled(
          sortedTasks.map((task) => this.executeTask(executionId, task))
        );
        const firstFailure = results.find((r) => r.status === "rejected");
        if (firstFailure && firstFailure.status === "rejected") {
          throw firstFailure.reason;
        }
      }

      await this.storage.updateWorkflowExecution(executionId, {
        status: "completed",
        completedAt: new Date(),
      });
    } catch (error: any) {
      await this.storage.updateWorkflowExecution(executionId, {
        status: "failed",
        completedAt: new Date(),
        error: error.message,
      });
    }
  }

  private async executeTask(executionId: string, task: WorkflowTask): Promise<void> {
    const taskExecution = await this.storage.createTaskExecution(executionId, task.id);

    try {
      await this.storage.updateTaskExecution(taskExecution.id, {
        status: "running",
        startedAt: new Date(),
      });

      let output = "";
      let exitCode = 0;

      if (task.type === "command" && task.command) {
        const result = await execAsync(task.command, {
          timeout: 300000,
          maxBuffer: 10 * 1024 * 1024,
        });
        output = result.stdout + (result.stderr || "");
      } else if (task.type === "install_packages" && task.packages) {
        const packages = task.packages.join(" ");
        const result = await execAsync(`npm install ${packages}`, {
          timeout: 600000,
          maxBuffer: 10 * 1024 * 1024,
        });
        output = result.stdout + (result.stderr || "");
      } else if (task.type === "run_workflow" && task.targetWorkflowId) {
        output = "Nested workflow execution not yet implemented";
      }

      await this.storage.updateTaskExecution(taskExecution.id, {
        status: "completed",
        completedAt: new Date(),
        output,
        exitCode,
      });
    } catch (error: any) {
      const errorOutput = error.stdout || error.stderr || error.message || "Unknown error";
      await this.storage.updateTaskExecution(taskExecution.id, {
        status: "failed",
        completedAt: new Date(),
        output: errorOutput,
        exitCode: error.code || 1,
        error: error.message,
      });
      throw error;
    }
  }
}
