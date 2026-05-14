import Matter from "matter-js";

export class BodyRegistry {
  private readonly bodies = new Map<string, Matter.Body>();

  register(id: string, body: Matter.Body): void {
    if (this.bodies.has(id)) {
      throw new Error(`Body with id '${id}' is already registered`);
    }

    this.bodies.set(id, body);
  }

  get(id: string): Matter.Body | undefined {
    return this.bodies.get(id);
  }

  getRequired(id: string): Matter.Body {
    const body = this.get(id);

    if (!body) {
      throw new Error(`Body with id '${id}' is not registered`);
    }

    return body;
  }
}
