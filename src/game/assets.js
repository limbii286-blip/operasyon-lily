/**
 * Sprite-ready görsel yöneticisi.
 * İsteğe bağlı PNG dosyaları public/assets/ altında bulunursa yükler;
 * bulunamazsa null döndürerek prosedürel Canvas illüstrasyonuna düşer.
 */

export const SPRITE_MANIFEST = {
  lily_idle: 'assets/sprites/lily_idle.png',
  lily_run: 'assets/sprites/lily_run.png',
  lily_run_sheet: 'assets/sprites/lily_run_sheet.png',
  lily_carry: 'assets/sprites/lily_carry.png',
  lily_sleep: 'assets/sprites/lily_sleep.png',
  lily_sleep_gingham: 'assets/sprites/lily_sleep_gingham.png',
  lily_natural_idle: 'assets/sprites/lily_natural_idle.png',
  lily_natural_run: 'assets/sprites/lily_natural_run.png',
  lily_natural_run_sheet: 'assets/sprites/lily_natural_run_sheet.png',
  lily_natural_carry: 'assets/sprites/lily_natural_carry.png',
  sude_idle: 'assets/sprites/sude_idle.png',
  sude_walk: 'assets/sprites/sude_walk.png',
  sude_walk_sheet: 'assets/sprites/sude_walk_sheet.png',
  sude_caught: 'assets/sprites/sude_caught.png',
  sude_caught_hold: 'assets/sprites/sude_caught_hold.png',
  sude_caught_hold_natural: 'assets/sprites/sude_caught_hold_natural.png',
  sude_caught_crouch: 'assets/sprites/sude_caught_crouch.png',
  sude_caught_crouch_natural: 'assets/sprites/sude_caught_crouch_natural.png',
  sude_catch_gingham_sheet: 'assets/sprites/sude_catch_gingham_sheet.png',
  sude_catch_natural_sheet: 'assets/sprites/sude_catch_natural_sheet.png',
  dad_idle: 'assets/sprites/dad_idle.png',
  dad_bend: 'assets/sprites/dad_bend.png',
  dad_table_gingham: 'assets/sprites/dad_table_gingham.png',
  dad_table_natural: 'assets/sprites/dad_table_natural.png',
  erkan_walk: 'assets/sprites/erkan_walk.png',
  erkan_walk_sheet: 'assets/sprites/erkan_walk_sheet.png',
  erkan_angry: 'assets/sprites/erkan_angry.png',
  erkan_catch_gingham_sheet: 'assets/sprites/erkan_catch_gingham_sheet.png',
  erkan_catch_natural_sheet: 'assets/sprites/erkan_catch_natural_sheet.png',
  seyhan_idle: 'assets/sprites/seyhan_idle.png',
  seyhan_walk: 'assets/sprites/seyhan_walk.png',
  seyhan_walk_sheet: 'assets/sprites/seyhan_walk_sheet.png',
  seyhan_angry: 'assets/sprites/seyhan_angry.png',
  seyhan_crouch_gingham: 'assets/sprites/seyhan_crouch_gingham.png',
  seyhan_crouch_natural: 'assets/sprites/seyhan_crouch_natural.png',
  seyhan_hold_gingham: 'assets/sprites/seyhan_hold_gingham.png',
  seyhan_hold_natural: 'assets/sprites/seyhan_hold_natural.png',
  seyhan_catch_gingham_sheet: 'assets/sprites/seyhan_catch_gingham_sheet.png',
  seyhan_catch_natural_sheet: 'assets/sprites/seyhan_catch_natural_sheet.png',
  selinay_idle: 'assets/sprites/selinay_idle.png',
  selinay_walk: 'assets/sprites/selinay_walk.png',
  selinay_walk_sheet: 'assets/sprites/selinay_walk_sheet.png',
  selinay_angry: 'assets/sprites/selinay_angry.png',
  selinay_crouch_gingham: 'assets/sprites/selinay_crouch_gingham.png',
  selinay_crouch_natural: 'assets/sprites/selinay_crouch_natural.png',
  selinay_hold_gingham: 'assets/sprites/selinay_hold_gingham.png',
  selinay_hold_natural: 'assets/sprites/selinay_hold_natural.png',
  pouf: 'assets/sprites/pouf.png',
  robot_vacuum: 'assets/sprites/robot_vacuum.png',
  bouncy_couch: 'assets/sprites/bouncy_couch.png',
  pillow: 'assets/sprites/pillow.png',
  creaky_floor: 'assets/sprites/creaky_floor.png',
  eko_sleep: 'assets/sprites/eko_sleep.png',
  eko_angry: 'assets/sprites/eko_angry.png',
  bed: 'assets/sprites/bed.png',
  cookie_plate: 'assets/sprites/cookie_plate.png',
  treat_jar: 'assets/sprites/treat_jar.png',
  sock: 'assets/sprites/sock.png',
  bg_kitchen: 'assets/backgrounds/bg_kitchen.png',
  bg_living_room: 'assets/backgrounds/bg_living_room.png',
  bg_bedroom: 'assets/backgrounds/bg_bedroom.png',
};

export class AssetManager {
  constructor() {
    /** @type {Map<string, HTMLImageElement | null>} */
    this.images = new Map();
    this.loaded = false;
  }

  /**
   * Manifestteki isteğe bağlı görselleri sessizce dener.
   * Eksik dosyalar hata fırlatmaz; prosedürel çizim kullanılır.
   */
  async loadAll() {
    const entries = Object.entries(SPRITE_MANIFEST);
    await Promise.all(
      entries.map(([key, src]) => this.#tryLoadImage(key, src)),
    );
    this.loaded = true;
  }

  /**
   * @param {string} key
   * @param {string} src
   * @returns {Promise<void>}
   */
  #tryLoadImage(key, src) {
    return new Promise((resolve) => {
      const img = new Image();
      let triedFallback = false;
      img.onload = () => {
        this.images.set(key, img);
        resolve();
      };
      img.onerror = () => {
        if (!triedFallback) {
          triedFallback = true;
          img.src = `./public/${src}`;
          return;
        }
        this.images.set(key, null);
        resolve();
      };
      img.src = `./${src}`;
    });
  }

  /**
   * @param {string} key
   * @returns {HTMLImageElement | null}
   */
  get(key) {
    return this.images.get(key) ?? null;
  }
}
