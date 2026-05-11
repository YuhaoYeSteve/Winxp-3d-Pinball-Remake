import Matter from "matter-js";

export class BodyRegistry {
  private readonly bodies = new Map<string, Matter.Body>();

  register(id: string, body: Matter.Body): void {
    this.bodies.set(id, body);
  }

  get(id: string): Matter.Body | undefined {
    return this.bodies.get(id);
  }
}
