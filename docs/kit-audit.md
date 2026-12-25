# Unit kit audit against the TABS wiki (December 2026)

All 139 units outside Custom, compared against their saved wiki cards (`loop/cards/<id>.md`, fetched 2026-10-17) by reading the code (December 18, 2026). No battles were run.

Kit means weapons, abilities, passives and how a unit moves. Numbers (health, damage, cooldowns, range, cost) and looks are out of scope: the balance pass set the numbers on purpose.

**Columns**
- **Size**
  - **big:** a defining mechanic is missing or wrong.
  - **small:** a secondary detail.
  - **OK:** nothing notable.
- **Suggested:** my recommendation.
  - **Build:** add what TABS has.
  - **Rework:** change what kind of unit it is.
  - **Keep:** leave ours as it is, on purpose or because it isn't worth the work.
  - **Later:** small, do it with a related piece of work.
- **Decision:** yours to fill in.

Any kit change means refitting that unit's price (`fit.mjs`) and rechecking the stages it appears in.

## Shared pieces (deciding one covers several units)

| # | Piece | Units | Suggested | Decision |
|---|---|---|---|---|
| S1 | **Targeting.** TABS targets the nearest enemy. Our archers, throwers and gunners shoot the enemy with the lowest health; our bosses and casters go for the most expensive enemy anywhere on the field. | Most ranged units and every boss or caster | Keep for now. Switching changes most battles and needs a full rebalance; decide on its own. | Keep ours (2026-12-18) |
| S2 | **Missile deflect.** Only the Samurai has it. | Lady Red Jade, Samurai Giant, Shogun, Thor (lightning block) | Build once, then add to each unit | Build for all four |
| S3 | **Sword parry.** Only the Teacher has it. | Captain, Pirate Queen, Shogun | Build once, then add to each unit | Build for all three |
| S4 | **Kick.** Only the Harpooner, Jester and Taekwondo have one. | Captain, Pirate Queen, Blackbeard, Lady Red Jade, Skeleton Giant | Later; cheap once S3 is done | Add to all five |
| S5 | **Dodge.** The melee front-flip is the Fencer's and Jester's only; the missile sidestep is the Painter's, Quick Draw's and Death Bringer's only. | Shogun, Teacher, Quick Draw (flip); Super Boxer (sidestep) | Build, by opening the existing ones to more units | Build all; the Teacher also keeps his distance |
| S6 | **Non-shield blockers.** Only parts named shield, buckler or pavise stop missiles. | Hay Baler (bales), Blunderbuss (barrel), Stoner (boulder in hand) | Build: tag those parts as blockers | Build all three; the Stoner stops blocking once he throws |
| S7 | **A burn that lasts and spreads.** Only the Infernal Whip leaves a burn. | Dragon, Wheelbarrow Dragon, Ballooner fireball | Build | Build, with spreading, for all three |
| S8 | **Riders who fight on alone.** Ours share one body and health. | Jouster, Raptor Rider, Sacred Elephant, Longship oarsmen, Tank riders, Dragon carriers, Chariot driver | Keep; a large piece of work for each | Split the Jouster, Raptor Rider, Dragon carriers, Longship oarsmen and Chariot driver; the Sacred Elephant and Tank riders stay one unit |
| S9 | **Fall damage.** None exists anywhere in the game. | Ballooner (and any throw) | Build only with the Ballooner | Ballooner only |
| S10 | **Friendly and self damage from blasts.** Ours only ever hurts enemies. | Bomb Cannon, Dragon breath, every blast | Keep | Friendly damage: blasts hurt everyone in them; refit every blast unit |
## Ancient

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Ballista | OK | | | | |
| Hoplite | small | Shield bash as a second weapon | Spear only | Later | Build: shield bash |
| Minotaur | small | Charges sooner when hit by a missile; grabs men | Charges only on range and cooldown; punches but never grabs | Later | Build: charges sooner when hit by a missile; no grab |
| Sarissa | OK | | | | |
| Shield Bearer | OK | | | | |
| Snake Archer | small | Snakes are units that enemies target | Snakes are effects nothing targets; adds a poison TABS doesn't have | Keep | Keep ours |
| Zeus | OK | | | | |

## Dynasty

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Dragon | big | Sets men on fire, and the fire spreads; four carriers kick, then fight on when the dragon dies; breath can burn allies | One hit plus flames that only draw; carriers only draw | Build the burn (S7); keep the carriers (S8) | Burn with spreading (S7); split the carriers (S8) |
| Firework Archer | OK | | | | |
| Hwacha | OK | | | | |
| Monk | OK | | | | |
| Monkey King | small | The staff grows mid-fight | Doesn't grow | Keep | Skip for now |
| Ninja | small | No abilities | Adds a teleport blink | Keep | Keep ours |
| Samurai | OK | | | | |

## Evil

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Death Bringer | OK | | | | |
| Exiled Sentinel | OK | | | | |
| Mad Mechanic | small | Fires from both claws | Right hand only | Keep | Keep ours |
| Shadow Walker | big | Teleports to the farthest enemy; each hit stacks a mark that makes the man take more damage from every Shadow Walker | Short blink toward the nearest enemy; marks only draw | Build | Build both: teleport to the farthest enemy, and marks that add damage |
| Tempest Lich | small | A storm cloud that stays and strikes anyone under it | One instant strike; the cloud only draws | Later | Build: a storm cloud that stays and strikes |
| Void Cultist | OK | | | | |
| Void Monarch | OK | | | | |

## Farmer

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Farmer | OK | | | | |
| Halfling | OK | | | | |
| Harvester | small | Dashes back when enemies get too close for a sweep | No back-dash | Later (S5) | Build: back-dash |
| Hay Baler | big | Bales soak up most missiles, fire and ballista bolts included | Bales only draw | Build (S6) | Bales block missiles (S6) |
| Potion Seller | small | Drunk men wander and stagger | Drunk men turn on their own side (changed on purpose 2026-12-10) | Keep | Keep ours |
| Scarecrow | OK | | | | |
| Wheelbarrow | OK | | | | |

## Good

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Celestial Aegis | OK | | | | |
| Chronomancer | OK | | | | |
| Devout Gauntlet | OK | | | | |
| Divine Arbiter | OK | | | | |
| Radiant Glaive | OK | | | | |
| Righteous Paladin | OK | | | | |
| Sacred Elephant | small | Elephant charge; rider and elephant can be split | Stomp and spears only; rider only draws | Later (charge); keep (S8) | Skip for now |
## Medieval

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Archer | OK | | | | |
| Bard | OK | | | | |
| Catapult | OK | | | | |
| Healer | small | Heals steadily while the beam holds | Full heal in one lump each cooldown | Keep | Keep ours |
| King | small | Each hit that lands shortens his sword's cooldown | Fixed cooldown | Later | Build: each hit that lands shortens his cooldown |
| Knight | OK | | | | |
| Squire | OK | | | | |

## Pirate

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Blunderbuss | big | Barrel armour soaks up almost every missile | Barrel only draws | Build (S6) | Barrel blocks missiles (S6) |
| Bomb Thrower | big | Drops a bomb that goes off when he dies; a bomb from each hand | Neither | Build the death bomb | Death bomb only; keep one-handed throws |
| Cannon | OK | | | | |
| Captain | big | Sword parry; kick | Neither (has the dragon pistol) | Build (S3, S4) | Parry and kick (S3, S4) |
| Flintlock | OK | | | | |
| Harpooner | OK | | | | |
| Pirate Queen | big | Parry with both swords; kick | Neither (has Bomb Spin) | Build (S3, S4) | Parry with both swords and kick (S3, S4) |
## Renaissance

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Balloon Archer | OK | | | | |
| Da Vinci Tank | big | Spins and fires all 16 cannons round it; spinning cannons hurt men touching it; balls shatter into fragments | An aimed spread of 8 at one target; spin and fragments only draw | Build the all-round volley; later the rest | All-round volley as it spins; contact damage and fragments later |
| Fencer | OK | | | | |
| Halberd | OK | | | | |
| Jouster | small | Rider fights on foot if the horse dies | One unit | Keep (S8) | Split (S8) |
| Musketeer | OK | | | | |
| Painter | OK | | | | |

## Spooky

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Candlehead | small | Candle fire only knocks men up | Adds a burn on every hit | Keep | Keep ours |
| Pumpkin Catapult | small | Bouncing pumpkins (unclear in the card) | Splash on impact; bounce only draws | Keep | Keep ours |
| Reaper | small | 3 m scythe; burst pushes; death explosion pushes then pulls | Strikes from 10 m; burst pulls; no death explosion | Match TABS | Match TABS |
| Skeleton Archer | OK | | | | |
| Skeleton Warrior | OK | | | | |
| Swordcaster | OK | | | | |
| Vampire | OK | | | | |

## Tribal

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Bone Mage | small | Whacks men up close with his staff | Only casts | Later | Build: staff blow up close |
| Chieftain | small | Two plain axes | Every blow splashes 2 m (boss profile) | Keep | Keep ours |
| Clubber | small | Sometimes jumps onto armoured men's heads | No jump | Later | Skip for now |
| Mammoth | small | Walking ground-shake that stuns and tramples; face takes extra damage | Tramples only while charging | Later | Build: walking ground-shake; no weak face |
| Protector | OK | | | | |
| Spear Thrower | OK | | | | |
| Stoner | small | The boulder in his hands blocks missiles | Doesn't | Later (S6) | Boulder blocks missiles until thrown (S6) |
## Viking

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Berserker | OK | | Reworked 2026-12-18 | | |
| Brawler | OK | | | | |
| Headbutter | OK | | | | |
| Ice Archer | big | No damage; freeze builds up until the man freezes solid, and he stays frozen when he dies; tougher men resist | 24 damage plus a flat slow | Build | Build as TABS: no damage, freeze builds to a full freeze scaled by toughness, frozen corpses |
| Jarl | big | Enrage below half health; Ice Arena | Neither; a plain boss with 2 m splash | Build | Build both: Enrage below half health, and Ice Arena (confirm what it does on the wiki first) |
| Longship | small | Carriers throw it once; oarsmen get out and fight | One unit that re-throws every 6 s; oarsmen only draw | Keep (S8) | Split the oarsmen (S8) |
| Valkyrie | small | Flies slowly until she engages, then fast | One flat speed | Later | Build: slow until she engages, then fast |
## Wild West

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Cactus | OK | | | | |
| Deadeye | OK | | | | |
| Dynamite Thrower | small | Walks in after his one throw; dynamite on a fuse (unclear in the card) | A thrower who keeps his distance; bursts on impact | Later | Skip the kit for now; new look: a woman with a narrow waist, wide hips, a long braid, a dress and boots (user, 2026-12-18) |
| Gunslinger | OK | | | | |
| Lasso | OK | | | | |
| Miner | OK | | | | |
| Quick Draw | small | Front-flip dodge of melee | Missile sidestep only | Later (S5) | Front-flip dodge (S5) |
## Legacy

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Banner Bearer | OK | | | | |
| Barrel Roller | small | Punches and rides one explosive barrel | Rolls a new exploding barrel every attack; never punches | Later | Skip for now |
| Blowdarter | small | Poisons when the dart hits | Poisons on firing, even if the dart misses | Build (a bug-sized fix) | Build: poison only when the dart hits |
| Boxer | OK | | | | |
| Chariot | big | No weapon; wheel blades run men down at 3× speed; a driver with gladius and shield | Swings ordinary blows | Rework | Rework as TABS: fast run-down with wheel-blade damage, no swing; the driver fights on when it breaks (S8) |
| Dark Peasant | small | 15 thrown exploding Dark Peasants | 5 bursting bolts, plus a grab-and-throw (changed on purpose) | Keep | Keep ours |
| Flag Bearer | OK | | | | |
| Peasant | OK | | | | |
| Pharaoh | big | Melee with sickle and flail; kneels every so often | Staff caster at 13 m; kneels on every shot | Rework | Rework as TABS: melee with sickle and flail; kneel as its own timed ability |
| Pike | OK | | | | |
| Poacher | OK | | | | |
| Super Boxer | small | Missile sidestep | None (has the exploding punch) | Later (S5) | Missile sidestep (S5) |
| Super Peasant | small | Flies at extreme speed | Walks, with short flying dashes and a teleport | Keep | Keep ours |
| Tank | big | Rams through lines; bashes with the barrel; three riders who punch and can be shot | Artillery that holds back and fires shells; crew only draw | Rework (crew S8) | Rework as TABS: drives in, rams, bashes with the barrel, no long-range shelling; riders stay one unit; redesign the look as a toy modern main battle tank instead of the teapot |
| Thor | big | Melee hammer that explodes on hit; lightning as a 10 s ability; lightning missile block | Ranged lightning caster who teleports forward | Rework (S2) | Keep the caster, plus a thrown hammer that flies back to his hand, hitting on the way out and back; lightning block (S2) |
| Wizard | big | Sword as his main weapon; spell that spins and bursts | Spell only, even point-blank | Rework | Replace with the Custom Wizard (look, sword cleave, staff blast) plus the spinning-burst spell; keep 1,200 and refit; remove custom.wizard |
## Secret

| Unit | Size | TABS has | Ours | Suggested | Decision |
|---|---|---|---|---|---|
| Artemis | OK | | | | |
| Ball 'n' Chain | OK | | | | |
| Ballooner | big | When the balloon lets go both fall, the man takes fall damage, and the Ballooner may become a fireball | A fixed lift then a drop: no damage, no fire | Build (S9, S7) | Fall damage and fireball burn (S9, S7) |
| Bank Robbers | small | The landed safe blocks the way; thrown early if a robber dies; the safe has its own health | The safe only draws; thrown on the first attack only | Later | Skip for now |
| Banshee | big | Ranged unit that curses from her hands | A melee diver; the curse is only a look | Rework | Rework as TABS: floats at range and curses from her hands (confirm what the curse does on the wiki first) |
| Blackbeard | big | Big Headbutt burst; kick; plain heavy anchors | No headbutt or kick; every blow splashes 3 m and launches | Build (S4) | Kick (S4), Big Headbutt burst, and drop the splash on anchor blows |
| Bomb Cannon | small | One bomb a shot; can blow itself up | Two a shot; no self-damage | Keep (S10) | Self and friendly damage (S10) |
| Bomb on a Stick | OK | | | | |
| Cavalry | small | Horse kicks men behind it; hoof shockwaves at any canter | No kick; shockwaves only while charging | Later | Build: hind kick, and hoof shockwaves at any canter |
| Cheerleader | big | Speeds up the most expensive friend's attacks (stacks); no heal | Heals the wounded; idle when no one is hurt | Rework | Both: attack-speed buff on the most expensive friend (stacking) when no one is hurt, heal otherwise; refit |
| Chu Ko Nu | OK | | | | |
| CLAMS | small | Quick biting clams; the throw does damage | The clams are hidden Halflings; the throw does none | Later | Skip for now (blades went through the clams until 24 December: last section) |
| Cupid | small | One arrow a shot | Two | Keep | Keep ours |
| Executioner | small | Single-target chop | 1.9 m splash | Keep | Keep ours |
| Fan Bearer | small | Smacks with the fan up close | Always blows the gust | Later | Build: fan smack up close |
| Gatling Gun | big | Spins up from a slow first shot to full rate over about 10 s; never reloads | Fixed bursts of 8 with a pause between | Build | Build the spin-up; continuous fire, resets with no target |
| Ice Giant | OK | | | | |
| Ice Mage | small | Frozen men lose health every second | Freeze only holds | Later | Build: frozen men lose health over time |
| Infernal Whip | small | Two whips; walks in like melee | One lash; a caster who keeps 13 m away | Later | Skip for now |
| Jester | OK | | | | |
| Lady Red Jade | big | Missile deflect; spinning kick | Neither | Build (S2, S4) | Deflect and spinning kick (S2, S4) |
| Mace Spinner | OK | | | | |
| Necromancer | small | Knife stab up close, his strongest blow | Throws the skull even point-blank | Later | Build: knife stab up close |
| Present Elf | small | The present holds a random unit from the whole game; punches after the throw | Steps through Peasant, Halfling and Squire; does nothing while the present is out | Later | Build: punches while the present is out; keep the fixed pool |
| Raptor | small | Hind-leg trample; bite that latches on; hops | Ordinary bite | Later | Skip for now |
| Raptor Rider | small | Rider fights on foot when the raptor dies | One body, one health | Keep (S8) | Split (S8) |
| Samurai Giant | big | Missile deflect | None | Build (S2) | Deflect (S2) |
| Sensei | small | Dashes back when an enemy closes; three rows of thrown stars | No back-dash; Tempest pushes and deflects but throws no stars | Later | Build: back-dash; no thrown stars |
| Shogun | big | Dodge; missile deflect; Hurricane Slash | Hurricane Slash only | Build (S2, S3/S5) | Deflect, parry and dodge (S2, S3, S5) |
| Shouter | small | Punches between shouts | Shouts only | Later | Build: punches between shouts |
| Skeleton Giant | small | Shield bash and kick; sword with no splash | Sword only, 3.6 m splash | Later (S4) | Kick (S4); shield bash and splash skipped for now |
| Solar Architect | OK | | | | |
| Taekwondo | small | No leap | Adds a flying kick | Keep | Keep ours |
| The Teacher | small | Dodges melee and keeps his distance | Parry only | Later (S5) | Dodge and keeps his distance (S5) |
| Tree Giant | OK | | | | |
| Ullr | OK | | | | |
| Vlad | OK | | | | |
| Wheelbarrow Dragon | big | Breathes fire from range and leaves men burning | A short-range melee puff, no burn | Rework (S7) | Rework as TABS: keeps range and breathes a flame cone with the S7 burn |
| Witch | OK | | | | |

## Summary

- **Build (signature ability missing):** Shadow Walker, Hay Baler, Blunderbuss, Bomb Thrower, Captain, Pirate Queen, Da Vinci Tank, Ice Archer, Jarl, Ballooner, Blackbeard, Gatling Gun, Lady Red Jade, Samurai Giant, Shogun, Dragon (burn).
- **Rework (wrong kind of unit):** Thor, Tank, Pharaoh, Wizard (Legacy), Chariot, Banshee, Cheerleader, Wheelbarrow Dragon.
- **Shared decisions (2026-12-18):** S1 keep, S2 to S7 build, S8 split five of seven, S9 Ballooner only, S10 friendly damage.
- **Big-gap decisions (2026-12-18):** every big-gap unit is decided; see its row. The Custom Wizard is removed and merged into the Legacy Wizard.
- **Small-gap decisions (2026-12-18):** every row decided; the Reaper matches TABS (decided after reading the wiki's Reaper Explosion).
- **Shared first:** S2 deflect, S3 parry, S5 dodge, S6 blockers and S7 burn unlock most of the Build list.

## Build status (2026-12-18)

Built, each checked in a short test battle (the ability fires and does what its row says):

- **Shared:** S2 deflect (Lady Red Jade, Samurai Giant, Shogun; Thor's block calls down lightning), S3 parry, S4 kick, S5 dodges (dodges now also fire against swung blows, which changes Fencer and Jester battles), S6 missile blockers, S7 burn, S9 Ballooner fall, S10 friendly blasts.
- **Big gaps:** Shadow Walker (teleport behind, marks), Bomb Thrower (death bomb), Da Vinci Tank (all-round ring), Gatling Gun (spin-up), Ice Archer (chill to freeze, no damage), Jarl (Enrage, Ice Arena), Blackbeard (kick, Big Headbutt, anchors without splash), Thor (thrown hammer that returns, hitting both ways).
- **Reworks:** Tank (rams and barrel bash, a toy battle tank in place of the teapot), Pharaoh (melee with sickle and flail, kneel on its own clock), Wizard (the Custom Wizard's look and kit on the Legacy Wizard plus the spinning burst at a man alone; `custom.wizard` removed), Chariot (bladed runs, no swing), Banshee (curse from 8 m, its damage drained over 3.5 s), Cheerleader (stacking cheer on the dearest friend when no one is hurt), Wheelbarrow Dragon (flame cone that burns).
- **Small gaps:** Blowdarter (poison only on a dart that strikes, as statuses now ride the missile), Minotaur, King, Hoplite, Bone Mage, Necromancer, Shouter, Present Elf, Fan Bearer, Harvester, Sensei, Ice Mage, Tempest Lich, Mammoth, Valkyrie, Cavalry.
- **Looks:** Dynamite Thrower as a woman in a dress and boots with a long braid; the Pharaoh's sickle and flail; the toy tank.
- **S8 rider splits:** when the Jouster, Raptor Rider, Dragon, Longship or Chariot falls, its riders step off and fight on (`RIDER_SPLIT`): the Jouster on foot (lance and shield), the Raptor Rider on foot (spear and shield), four Dragon Carriers (fists; our Dragon is a stove, so they are its stokers), three Oarsmen (oars) and the Chariot Driver (shovel and buffer shield). They are hidden units (`hidden` in `rosterManifest.ts`), kept out of the shop and the loop's roster, and are priced in with the unit they ride. Not checked under the worker prototype (`?mirror=1`), which may still draw the rider on the fallen mount.
- **The joust** (found in play after the audit: the Jouster rammed horse into horse and both fell through the floor): each run now passes the man left side to left side, the lance laid across the horse's neck onto him from the run's start and landing as he goes by (not swung by the arm); a blow's stagger does not stop him to brawl beside the man; he rides on, wheels and comes again; he tramples only smaller men. The wood lance rides the game's couched lance node, so it is held level instead of up in the air. No horse rider (the Jouster, the Lasso, the Cavalry's horse) is knocked over while alive (`RuntimeUnit.keepsLevel`): a topple is drawn from the rider's ragdoll, which carried the horse into the ground.
- **Unhorsing** (the user, after the joust: "give them a chance to knock the person off the horse dynamically"; any heavy blow on any rider, the horse galloping off): every blow or blast on the Jouster, Lasso or Cavalry is weighed by its push (`UNHORSE`): under 10 (a knight's or berserker's blow) never, then rising to a 60% chance by about 35 (a giant's, the Mammoth's or the Reaper's); a lance on the pass pushes 4 plus the two horses' closing speed, about one pass in three between two Jousters. Thrown, the rider lands on foot with the horse's share of health left (the Jouster on Foot, and two new hidden units, the Lasso on Foot and the Cavalry Rider, with wood designs) and the horse gallops off for 5 s and is gone, no longer aimed at or counted. The Cavalry was left out by mistake until 2026-12-23 (his horse is an actor of its own, and only it was asked whether it rides): he was never knocked off, but toppled, lay beside his horse and was back in the saddle. Knocked off for good, and no longer lying down between blows, he was worth a third more than his price, so his health and damage were cut to 0.7 of what they were (1098 health, damage x0.952): margin 0.03 +-0.04 alone and 0.01 +-0.04 beside seven Hoplites at 1800. The two new riders have no `BODY_REF` yet (their blows scale 1).
- **Reaper:** the scythe reaches 3 m (no more force push from 10 m) and its shockwave throws men out; the Reaper Explosion (`REAPER_DEATH`) where he falls hurts everyone within 3 m for a sixth of a blow and throws them out, then 0.7 s later everyone within 6 m for two thirds of a blow, hauled in to land near the middle.
- **Swing speeds** (`BODY_REF`) measured for the reworked Pharaoh and Wizard, the Reaper and the riders on foot.

- **Gatling Gun fire rate** (found in the refit): it only fires when its decision runs, about every 0.18 s, so at full spin (a bullet every 0.12 s) it never reached its rate. Each pull now fires the bullets owed since the last one, at most three (`GATLING_SPIN.most`).

## Refit (2026-12-19)

Every unit off its target by more than 0.15 after the kit work whose kit or rules changed (the reworks, the riders, every blast unit after S10) was fitted with `fit.mjs` on one frozen build (`output/balance/kit38-fit`), melee units on the solo score, ranged ones with the hoplite escort, heroes to +0.2, and the 26 fits written by `apply.mjs`. Rescored on a fresh build, every one is within 0.15 of its target.

- **Weaker** (health and damage scaled by f): Chariot 0.43, Teacher 0.64, Harvester 0.81, Wheelbarrow Dragon 0.39, Ballooner 0.31, Jouster 0.36, Lasso 0.70, Mammoth 0.82, Tank 0.30, Tempest Lich 0.33, Cannon 0.64, Stoner 0.75, Blowdarter 0.41, Dragon 0.45, Necromancer (health only, his summons do his work) 0.11.
- **Stronger:** Pharaoh 2.39 (his damage was still a caster's), Reaper 1.53, Lady Red Jade 1.29, Super Boxer 1.36, Catapult 1.74, Pumpkin Catapult 1.95, Bone Mage 1.22, Bomb Thrower 1.70, Dynamite Thrower 1.32, Gatling Gun 1.67, Banshee 2.37.
- **By price**, as stats could not move them: the Raptor Rider 450 to 850 (at a tenth of its stats it still won: the rider who steps off carries it), the Barrel Roller 350 to 200 (its score barely moves with its stats). At those prices, over three seeds (`output/balance/fit41-price`, `fit40-price`), the Raptor Rider scores +0.02 solo and −0.07 with the escort, the Barrel Roller −0.03 solo but −0.34 with the escort. `score.mjs --cost` changes only the numbers fielded, while in the game health follows the price, so the Raptor Rider's health multiplier was cut to 0.205 to keep the health it had at 450.
- **Stages:** the 26 stages the refit could make harder (an enemy that got stronger, or a best army built on a unit that got weaker) were searched again with `stage-budget.mjs` (`output/balance/fit39-stages`, and `fit40-stages` for the four whose best army used the Raptor Rider, searched again at its new price). 19 win as they are; 7 were raised: `dynasty.area_of_effect` 4700→5450, `dynasty.viking_army` 6600→7300, `pirate.arrows_and_arrow` 4500→4950, `wild_west.spooky_army` 10900→12000 (its Reaper is stronger), `fantasy_evil.encircling_tribe` 2800→3100, `fantasy_evil.storm_the_fortress` 6400→7400, `fantasy_good.royal_archers` 4500→7450 (it was won by cheap Raptor Riders; the best army now needs half as much again). The regression suite passes, 112 of 112.

Left alone, for a later decision: units off target since before the kit work whose kit did not change (Wheelbarrow, Chieftain, Raptor, Executioner and about thirty more; fitted on 24 December, below), and the units whose worth is not their own fighting (Ice Archer, Flag, Banner and Fan Bearer, Shouter; Cheerleader and Healer are supports).

## Melee on raised ground (2026-12-20)

From 14 December, when the physical swings became the default, a soft man's fist kept the height of the ground he is drawn on while the battle he strikes in is flat, so melee passed over everyone's head on raised ground (16 men on the Hill lost 20 health in 15 s). Mended in `Ragdolls.softPoint` and `softKickAt`. The same seeded fight on every stage came out differently on 18 of 70, against none for the old build fought twice.

All 70 stages were then checked at budget / 1.1, first with the best units earlier searches found, the misses with the full search and six seeds (`output/balance/slope41-stages`). 60 stand; ten were raised: `spooky.breakout` 6350→9450, `wild_west.spooky_army` 12000→13200, `dynasty.viking_army` 7300→8450, `fantasy_evil.storm_the_fortress` 7400→8550, `adventure.tree_tribe` 3000→4000, `renaissance.renaissance_vs_ancient_2` 8000→8800, `pirate.boom_and_the_units_go_down` 4200→4900, `legacy.thor_s_battle` 5000→5500, `challenge.a_warm_welcome` 2200→2450, `renaissance.renaissance_vs_farmer_1` 750→850. Each raise was then fought by the same army on the last commit and on the mended build: three come from the mend (`tree_tribe`, `renaissance_vs_farmer_1`, `spooky_army`); six fight the same either way and had drifted with the unit changes before it (`renaissance_vs_ancient_2`, `boom_and_the_units_go_down`, `thor_s_battle`, `a_warm_welcome`, `viking_army`, `storm_the_fortress`); `breakout` lost on both and worse after the mend, so it is both. `viking_army` is the closest (+0.002 over six seeds), `wild_west.laughing_knights` the closest of those left as they were (+0.013). The 112 regression scenarios pass on the final build, the worker the same as the page but for the known recap check (three gallery checks that timed out in the worker under load match when run alone), and the Hill and Defend the Castle wood sets keep the same battle, now with hits (54 and 49).

## The units never tuned (2026-12-24)

What the refit had left alone. 142 of the 144 units in the shop were scored on one frozen build (the two Custom units at 9,999,999 keep that price on purpose), and 41 whose worth is their own fighting were more than 0.15 off: 29 too strong, 12 too weak. The user was shown them and said "Change all 41". They were fitted on that build, written by `apply.mjs`, and scored again on a build of the result in fights no fit had used (seeds 3 to 5; the two nearest the line on 6 to 8 as well): every one is within 0.10 of its target, half of them within 0.03. In brackets how far off the target (0, heroes +0.2) each was before and is now, melee units alone, those who shoot or cast beside seven Hoplites.

- **Weaker, same price** (health and damage times f): Protector 0.87 (+0.30, now −0.04), Squire 0.74 (+0.37, −0.01), Headbutter 0.84 (+0.17, +0.04), Brawler 0.69 (+0.37, −0.02), Vampire 0.67 (+0.40, −0.02), Miner 0.78 (+0.21, −0.01), Cactus 0.58 (+0.30, −0.01), Poacher 0.77 (+0.21, +0.04), Boxer 0.86 (+0.15, +0.01), Chariot 0.78 (+0.34, +0.01), Tank 0.78 (+0.20, 0.00), Radiant Glaive 0.87 (+0.16, +0.02), Righteous Paladin 0.82 (+0.25, +0.01), Chronomancer 0.83 (+0.17, −0.02), Ball 'n' Chain 0.65 (+0.43, +0.04), Ice Mage 0.84 (+0.18, −0.07), Infernal Whip 0.62 (+0.29, −0.03), Witch 0.60 (+0.33, −0.05), Solar Architect 0.56 (+0.40, 0.00). The Candlehead (+0.55, −0.01) keeps his health and damage and throws half as often (`cooldownMultiplier` 0.61 to 1.12, `fit.mjs --rate-only`): it is his fire that does the harm, and his damage number does not set it.
- **Stronger, same price:** King 1.21 (−0.16, −0.08), Shield Bearer 1.12 (−0.25, −0.02), Monkey King 1.36 (−0.23, −0.01), Fencer 1.18 (−0.15, +0.02), Lasso 1.14 (−0.20, +0.10), Deadeye 1.09 (−0.15, −0.07), Devout Gauntlet 1.22 (−0.20, +0.04), Taekwondo 1.23 (−0.28, −0.07), Bank Robbers 1.28 (−0.21, −0.03), Shogun 1.33 (−0.16, 0.00).
- **Dearer, with a smaller cut** (the user's choice, as for the heroes on 11 December; at the old price each would have lost about half its strength or more): Wheelbarrow 1,000 to 1,700, 0.77 (+0.75, +0.04), Chieftain 400 to 800, 0.69 (+0.72, −0.06), Raptor 200 to 300, 0.74 (+0.60, +0.06), Executioner 350 to 500, 0.78 (+0.51, +0.06), Zeus 2,000 to 3,000, 0.80 (+0.27, +0.02).
- **By price alone:** Samurai 140 to 200 (+0.34, −0.04), Hoplite 180 to 230 (+0.30, −0.04), Knight 650 to 790 (+0.17, +0.05), Clubber 70 to 55 (−0.19, −0.03): every score is taken against these four and four more, so what they can do stays as it was, and `REFERENCE_COST` in `score.mjs` goes on counting them at the old prices: no other score moved. Ballista 900 to 1,800 (+0.30, +0.07) and Skeleton Archer 180 to 95 (−0.26, +0.02): more or less health and damage hardly changes what they are worth. All six have exactly the health they had.
- **The Wheelbarrow's riders** follow his damage number now (`WHEELBARROW_RAM` is `scaled`, and so are the apples and the knife in `_crewsFight`): until then it moved nothing but his health.
- **Heroes** (+0.2) among the 41: King, Zeus, Monkey King, Tank, Chronomancer, Shogun. The user was told that Zeus, the Chronomancer, the Jarl, Vlad and the Death Bringer count as heroes, and named none to change.
- **Left as they are:** the Barrel Roller (right alone, −0.34 beside Hoplites; settled on 19 December), the supports (next section), and the Custom Shadow Puppet (−0.32) and Dark Puppetmaster (−0.21).
- **Stages:** all 70 were fought again at the budget less a tenth, the best armies of earlier searches first (`output/balance/levels44-quick`), and 58 stood. The twelve that missed were searched wider (`wide44`), and the army a level now rests on was fought on fresh numbers, a dozen times where it had won clearly and two dozen where it had not (`sure44`; the 22 levels won by 0.65 or more were left at that). 68 stand and two are raised: `wild_west.laughing_knights` 3700→4550 (6 Ball 'n' Chains and a Gatling Gun, 18 fights of 24; the Ball 'n' Chain, its best man, is a third weaker, and none of 31 cheaper mixtures of its three units holds) and `legacy.thor_s_battle` 5500→6050 (33 Bards, a Monkey King and a Captain, 21 of 28; five Wheelbarrows had won it, at 1,000 each). Thor's Battle is on the line rather than over it: of some 460 armies the best at the old budget less a tenth, 25 Bards, 2 Dragons and a Jarl set down from the back, wins 17 fights of 26 and comes out at 0.00.
- **How a stage's best army is looked for** changed with it, or ten budgets would have gone up for nothing. `stage-budget.mjs` bought pairs half and half, and half the coins often buy no dear unit at all; it never tried a third kind, nor one cheap companion: a Monkey King alone loses A Warm Welcome (−0.04 over 72 fights) and wins it with a Candlehead beside him (+0.29 over 28). `--shares 0.5,0.75,0.25` buys other parts, `--third 2` puts a third kind behind the best two, `--army` fights one very army as often as asked, and the new budget is 1.1 times what the winning army costs, not the whole step it was found on. A narrow winner needs its two dozen fights: five armies won every one of their first two or four fights on Thor's Battle and lost over the next 24, and Big Brawl's from the first check won +0.12 over its few and lost −0.05 over 72. Where each man stands tells as much: 27 Bards with 2 Dragons and a Jarl come out at +0.02, 30 with the same three at −0.31.
- **The armies those stages rest on**, for the next recheck: `introduction.longships` 1 Minotaur, 8 Snake Archers; `legacy.siege` and `simulation.siege` 7 Radiant Glaives, 1 Mammoth; `fantasy_evil.storm_the_fortress` 20 Jesters, 1 Banshee; `fantasy_evil.encircling_tribe` 4 Raptors, 4 Chu Ko Nu, 1 Ballooner; `spooky.cave` 1 Reaper, 1 Candlehead; `spooky.breakout` 27 Skeleton Warriors, 8 Vampires, 24 Candleheads; `dynasty.viking_army` 15 Monks, 7 Ninjas, from the back; `dynasty.area_of_effect` 3 Dragons, 7 Monks, 1 Samurai, from the back; `wild_west.shogun_s_samurai` 6 Ball 'n' Chains, 3 Bank Robbers, 1 Gatling Gun; `wild_west.spooky_army` 2 Bank Robbers, 5 Gatling Guns; `challenge.a_warm_welcome` 1 Monkey King, 1 Candlehead; `challenge.big_brawl` 1 Wheelbarrow, 9 Radiant Glaives; `challenge.zeus` 3 Catapults.
- **What goes with it:** the damage on the cards was measured again (`unit-damage.mjs`), and the Squire's card no longer calls him good value. Seven of the eight ready-made battles were evened out again: on the final build red wins between 7 and 16 of two dozen fights of each (`ready-battles.mjs`). The strike in the check `gallery_spell_dome` fells all six of its Squires now, which ended the battle before the check was over, so a seventh stands clear of it. The 112 regression scenarios pass.
- **The scripts:** `fit.mjs` and `breakeven.mjs` take `--known`, a score already taken, and then need two or three more where halving the range took six to eight (`slope.mjs`); `fit.mjs --rate-only` fits how often a unit strikes; `run.mjs` scores one unit a process, a whole round in minutes; all of them build their page with `headless=1`.

## The supports, and the clams no sword could hit (2026-12-24)

The seven whose worth is not their own fighting were left out of the round above. They were measured on one frozen build of it, the user was shown the list and said "Make all four", and the four were scored again on a build of the result, in fights no earlier run had used.

| Unit | Was | Worth, small armies | Worth, large armies | Now | Score now, small and large |
|---|---|---|---|---|---|
| CLAMS, mended | 95 | 330 to 400 | 420 to 480 | 380 | −0.02, +0.11; alone −0.11 |
| Healer | 170 | 98 to 102 | 140 | 120 | −0.03, 0.00 |
| Flag Bearer | 110 | 58 to 62 | 71 | 70 | −0.04, −0.01 |
| Scarecrow | 280 | 170 to 215 | 212 | 200 | −0.04, 0.00 |
| Present Elf | 220 | 188 to 193 | 212 | 220 | (−0.14, −0.04) |
| Cheerleader | 200 | 172 to 242 | 238 | 200 | (−0.06, +0.06) |
| Banner Bearer | 25 | 14 to 32 | not measured | 25 | (+0.04) |

- **What "worth" is:** both sides field the same army (small: about 2,000 coins; large: about 4,100), one adds two to six of the support (four or twelve Banner Bearers), the other ordinary men; the coins of ordinary men that come out even with them are what the support is worth. The scores are at the price, 144 fights each and size (0 is worth the price), those in brackets from the measuring itself. The three that only became cheaper keep the health and damage they had.
- **The CLAMS' fault.** A clam he throws is a Halfling under a shell, with his own body switched off. Since the physical swings (14 December) a blow lands on the body part it meets, and a part that is switched off is not there (`isLive`, `physics/hits.ts`), so swords, spears and clubs went through the clams; arrows and blasts struck them as ever. Six Hoplites killed none of 24 of them and hurt none; in the same battle now 13 of 30 fall. Such a man says so now (`RuntimeUnit.underCover`). Of all kinds of unit only these are hidden so. The best armies found for three stages had been Clams for that reason.
- **Why 380.** While nothing could hit the clams no price was right: alone the CLAMS still won at 330 (+0.29), and in armies they were worth between 200 and 360. Halflings that lasted 6 s instead, two or one to a throw, or throws half as often did not cure it. Mended, with the throw as it was, they come out even alone at 350, in small armies at 330 to 400 and in large ones at 420 to 480.
- **What a support is worth hangs on who stands before him.** All are worth more in a large army. A Healer is worth least among archers; a Cheerleader is worth 240 to 360 behind a Jarl or a King who fights alone, nothing behind Zeus, and little behind archers.
- **A price is part of the battle, a little:** a boss goes for the dearest enemy (`TargetPriority.HighestCost`) and a Cheerleader cheers the dearest friend. So the six stages whose enemies have a Healer, a Flag Bearer or a Scarecrow were fought by their best armies on the old build and the new, two dozen fights each: all are the same to the digit.
- **Stages:** no budget moves. The three that Clams had won are won without them at the budget less a tenth, over two dozen fights: `fantasy_evil.raze_the_homestead` by 1 Gatling Gun and 2 Ballooners (23 of 24, and 24 of 24 on other numbers), `adventure.final_destination_wheelbarrow` by 2 Chu Ko Nu (24 of 24), `fantasy_evil.blasted_skirmish` by 1 Gatling Gun and 6 Chu Ko Nu (23 of 24, and 17 of 24).
- **`support-score.mjs` was rewritten.** It had four fights to a point, a straight line laid through a bent curve, and set everyone who was added 8.5 m back, so that the bearers' rings (3 m) never held the front rank. Now a curve is fitted to all the fights of a unit, whoever fights hand to hand stands right behind the army, and only those who stood there at the start are scored. Ordinary men measured the same way come out at what they cost: the Squire 109 for 100, the Archer 103 and 113 for 100, the Berserker 266 and 263 for 250. `support-price.mjs` belongs to the old way.
