import Phaser from 'phaser';

/**
 * Generates crisp, original procedural sprites & light textures in Phaser 4
 * so Dig & Dash has rich atmospheric Limbo-inspired silhouettes paired with
 * luminous color accents, with zero external binary dependencies.
 */
export function generateProceduralTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('bram')) return;

  // 1. Bram — stocky silhouette miner with glowing helmet rim, beard & backpack
  const bram = scene.make.graphics({ x: 0, y: 0 }, false);
  // Boots
  bram.fillStyle(0x0b0d12, 1);
  bram.fillRoundedRect(13, 50, 10, 12, 3);
  bram.fillRoundedRect(26, 50, 10, 12, 3);
  // Backpack
  bram.fillStyle(0x281e18, 1);
  bram.fillRoundedRect(6, 22, 12, 24, 4);
  bram.lineStyle(1.5, 0xc78946, 0.7);
  bram.strokeRoundedRect(6, 22, 12, 24, 4);
  // Coat / Torso silhouette
  bram.fillStyle(0x131720, 1);
  bram.fillRoundedRect(13, 21, 24, 31, 7);
  // Scarf accent
  bram.fillStyle(0xd86f3a, 1);
  bram.fillRoundedRect(14, 21, 22, 6, 3);
  // Head
  bram.fillStyle(0x1d1c22, 1);
  bram.fillCircle(26, 15, 10);
  // Beard
  bram.fillStyle(0x3a2a21, 1);
  bram.fillTriangle(21, 18, 35, 18, 29, 27);
  // Glowing eyes
  bram.fillStyle(0xfff1c9, 1);
  bram.fillCircle(30, 14, 2.2);
  // Miner Helmet + brass lamp
  bram.fillStyle(0x2b2f3d, 1);
  bram.fillEllipse(25, 8, 24, 11);
  bram.fillStyle(0xffcb5c, 1);
  bram.fillCircle(35, 9, 3.6);
  // Shovel silhouette on right hand
  bram.lineStyle(3, 0x7b5638, 1);
  bram.lineBetween(33, 30, 46, 18);
  bram.fillStyle(0x9fb0c8, 1);
  bram.fillTriangle(43, 14, 52, 12, 48, 23);
  bram.generateTexture('bram', 56, 64);
  bram.destroy();

  // 2. Lumi — cute translucent glowing cave ghost
  const lumi = scene.make.graphics({ x: 0, y: 0 }, false);
  // Soft outer aura
  lumi.fillStyle(0x9dffe0, 0.22);
  lumi.fillCircle(28, 28, 25);
  lumi.fillStyle(0xbaffea, 0.45);
  lumi.fillCircle(28, 26, 17);
  // Cute ghost body
  lumi.fillStyle(0xffffff, 0.96);
  lumi.fillCircle(28, 24, 12);
  lumi.fillRoundedRect(16, 22, 24, 18, 8);
  // Wavy little tail wisps
  lumi.fillCircle(20, 39, 4.5);
  lumi.fillCircle(28, 41, 5);
  lumi.fillCircle(36, 39, 4.5);
  // Expressive eyes
  lumi.fillStyle(0x13222b, 1);
  lumi.fillCircle(24, 23, 2.3);
  lumi.fillCircle(32, 23, 2.3);
  lumi.fillStyle(0xffffff, 1);
  lumi.fillCircle(23.2, 22.2, 0.8);
  lumi.fillCircle(31.2, 22.2, 0.8);
  // Warm heart core
  lumi.fillStyle(0xffe084, 0.85);
  lumi.fillCircle(28, 30, 3.6);
  lumi.generateTexture('lumi', 56, 56);
  lumi.destroy();

  // 3. Soft radial glow texture (used for dynamic light halo, mushroom glow, crystal core)
  const glowCanvas = scene.textures.createCanvas('glow_radial', 256, 256);
  if (glowCanvas) {
    const ctx = glowCanvas.getContext();
    const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.58)');
    grad.addColorStop(0.62, 'rgba(255,255,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    glowCanvas.refresh();
  }

  // 4. Soft dust / ember particle
  const dot = scene.make.graphics({ x: 0, y: 0 }, false);
  dot.fillStyle(0xffffff, 1);
  dot.fillCircle(8, 8, 6);
  dot.fillStyle(0xffffff, 0.4);
  dot.fillCircle(8, 8, 8);
  dot.generateTexture('particle_soft', 16, 16);
  dot.destroy();

  // 5. Coin sprite
  const coin = scene.make.graphics({ x: 0, y: 0 }, false);
  coin.fillStyle(0xffc940, 1);
  coin.fillCircle(10, 10, 9);
  coin.lineStyle(2, 0xfff2a6, 1);
  coin.strokeCircle(10, 10, 6.5);
  coin.fillStyle(0x9e630c, 1);
  coin.fillRect(9, 6, 2, 8);
  coin.generateTexture('coin', 20, 20);
  coin.destroy();

  // 6. Gem sprite
  const gem = scene.make.graphics({ x: 0, y: 0 }, false);
  gem.fillStyle(0x63f5ff, 1);
  gem.fillPoints(
    [
      new Phaser.Math.Vector2(12, 1),
      new Phaser.Math.Vector2(23, 10),
      new Phaser.Math.Vector2(12, 25),
      new Phaser.Math.Vector2(1, 10),
    ],
    true,
  );
  gem.fillStyle(0xffffff, 0.55);
  gem.fillTriangle(12, 2, 19, 10, 12, 12);
  gem.generateTexture('gem', 24, 26);
  gem.destroy();

  // 7. Treasure Chest (closed & opened)
  const chestClosed = scene.make.graphics({ x: 0, y: 0 }, false);
  chestClosed.fillStyle(0x52311b, 1);
  chestClosed.fillRoundedRect(4, 14, 44, 28, 5);
  chestClosed.fillStyle(0x704324, 1);
  chestClosed.fillRoundedRect(4, 8, 44, 12, 6);
  chestClosed.lineStyle(3, 0xf2ba49, 1);
  chestClosed.strokeRoundedRect(4, 10, 44, 32, 5);
  chestClosed.fillStyle(0xffda6b, 1);
  chestClosed.fillRoundedRect(22, 19, 8, 9, 2);
  chestClosed.generateTexture('chest_closed', 52, 46);
  chestClosed.destroy();

  const chestOpen = scene.make.graphics({ x: 0, y: 0 }, false);
  chestOpen.fillStyle(0x52311b, 1);
  chestOpen.fillRoundedRect(4, 18, 44, 24, 5);
  chestOpen.fillStyle(0xffde68, 1);
  chestOpen.fillEllipse(26, 18, 36, 14);
  chestOpen.fillStyle(0x704324, 1);
  chestOpen.fillRoundedRect(4, 3, 44, 11, 5);
  chestOpen.lineStyle(3, 0xf2ba49, 1);
  chestOpen.strokeRoundedRect(4, 18, 44, 24, 5);
  chestOpen.generateTexture('chest_open', 52, 46);
  chestOpen.destroy();

  // 8. Cave Bat silhouette
  const bat = scene.make.graphics({ x: 0, y: 0 }, false);
  bat.fillStyle(0x130c18, 1);
  bat.fillTriangle(16, 12, 1, 3, 7, 17);
  bat.fillTriangle(16, 12, 31, 3, 25, 17);
  bat.fillCircle(16, 13, 5);
  bat.fillStyle(0xff4f5e, 1);
  bat.fillCircle(14, 12, 1.4);
  bat.fillCircle(18, 12, 1.4);
  bat.generateTexture('bat', 32, 22);
  bat.destroy();

  // 9. Diggable Rock Tile (with cracks overlay)
  const rock = scene.make.graphics({ x: 0, y: 0 }, false);
  rock.fillStyle(0xffffff, 1);
  rock.fillRoundedRect(1, 1, 46, 46, 7);
  rock.lineStyle(2, 0x000000, 0.35);
  rock.strokeRoundedRect(2, 2, 44, 44, 6);
  rock.fillStyle(0xffffff, 0.16);
  rock.fillRoundedRect(6, 5, 18, 10, 4);
  rock.fillStyle(0x000000, 0.22);
  rock.fillCircle(34, 34, 6);
  rock.fillCircle(15, 32, 4);
  rock.generateTexture('dig_block', 48, 48);
  rock.destroy();

  // 10. Glowing Cave Mushroom
  const mush = scene.make.graphics({ x: 0, y: 0 }, false);
  mush.fillStyle(0x28323d, 1);
  mush.fillRoundedRect(13, 18, 6, 16, 3);
  mush.fillStyle(0x63f0c8, 0.95);
  mush.fillEllipse(16, 16, 26, 15);
  mush.fillStyle(0xffffff, 0.75);
  mush.fillCircle(11, 14, 2.5);
  mush.fillCircle(20, 15, 2);
  mush.generateTexture('mushroom', 32, 36);
  mush.destroy();

  // 11. Old Mine Cart
  const cart = scene.make.graphics({ x: 0, y: 0 }, false);
  cart.fillStyle(0x2c303a, 1);
  cart.fillPoints(
    [
      new Phaser.Math.Vector2(4, 10),
      new Phaser.Math.Vector2(60, 10),
      new Phaser.Math.Vector2(52, 34),
      new Phaser.Math.Vector2(12, 34),
    ],
    true,
  );
  cart.lineStyle(2.5, 0x828c9c, 0.8);
  cart.strokeRect(10, 14, 44, 16);
  cart.fillStyle(0xffcb57, 0.9);
  cart.fillCircle(26, 10, 7);
  cart.fillCircle(38, 11, 6);
  cart.fillStyle(0x161920, 1);
  cart.fillCircle(18, 38, 7);
  cart.fillCircle(46, 38, 7);
  cart.generateTexture('minecart', 64, 46);
  cart.destroy();

  // 12. Camp Lantern / Note Signpost
  const camp = scene.make.graphics({ x: 0, y: 0 }, false);
  camp.fillStyle(0x4b3321, 1);
  camp.fillRect(16, 10, 5, 34);
  camp.fillStyle(0xd9be93, 1);
  camp.fillRoundedRect(20, 14, 16, 13, 2);
  camp.fillStyle(0xffae47, 1);
  camp.fillCircle(12, 18, 5);
  camp.generateTexture('camp_note', 40, 46);
  camp.destroy();

  // 13. Merchant Stall
  const stall = scene.make.graphics({ x: 0, y: 0 }, false);
  stall.fillStyle(0x4f321c, 1);
  stall.fillRect(8, 18, 6, 46);
  stall.fillRect(72, 18, 6, 46);
  stall.fillStyle(0x704526, 1);
  stall.fillRoundedRect(6, 42, 74, 22, 4);
  stall.fillStyle(0x9e3636, 1);
  stall.fillRoundedRect(2, 6, 82, 16, 6);
  stall.fillStyle(0xffcc5c, 0.95);
  stall.fillCircle(20, 26, 5);
  stall.fillCircle(66, 26, 5);
  stall.generateTexture('shop_stall', 86, 66);
  stall.destroy();
}
