import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * JSON fayldagi ombor. MongoDB/PostgreSQL ga o'tish uchun shu to'rt metodni
 * (getUser, updateUser, listUsers, deleteUser) qayta yozish kifoya, boshqa kod o'zgarmaydi.
 */
export class JsonStore {
  #file;
  #users = {};
  #timer = null;
  #writing = Promise.resolve();

  constructor(file) {
    this.#file = file;
  }

  async init() {
    await fs.mkdir(path.dirname(this.#file), { recursive: true });
    try {
      this.#users = JSON.parse(await fs.readFile(this.#file, 'utf8')).users ?? {};
    } catch (err) {
      if (err.code !== 'ENOENT') throw new Error(`Ma'lumotlar faylini o'qib bo'lmadi (${this.#file}): ${err.message}`);
    }
    return this;
  }

  /** Foydalanuvchi nusxasi yoki null */
  async getUser(id) {
    return Object.hasOwn(this.#users, id) ? structuredClone(this.#users[id]) : null;
  }

  /** `mutate(user)` ni atomar bajaradi va uning natijasini qaytaradi */
  async updateUser(id, createDefault, mutate) {
    const user = Object.hasOwn(this.#users, id) ? this.#users[id] : (this.#users[id] = createDefault());
    const result = mutate(user);
    this.#schedule();
    return { user: structuredClone(user), result };
  }

  async listUsers() {
    return Object.values(structuredClone(this.#users));
  }

  async deleteUser(id) {
    delete this.#users[id];
    this.#schedule();
  }

  #schedule() {
    this.#timer ??= setTimeout(() => {
      this.flush().catch((err) => console.error('[store] saqlashda xato:', err.message));
    }, 300);
  }

  flush() {
    clearTimeout(this.#timer);
    this.#timer = null;
    const write = async () => {
      const tmp = `${this.#file}.tmp`;
      await fs.writeFile(tmp, JSON.stringify({ users: this.#users }, null, 2));
      await fs.rename(tmp, this.#file);
    };
    this.#writing = this.#writing.then(write, write);
    return this.#writing;
  }
}
