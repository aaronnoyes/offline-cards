# Theme research notes

42 themes, 191 groups. Queries are in ../themes.json. Control and Extra turns use `otag:counterspell` and `otag:extra-turn`.

## How far to trust this

- Article pages were not opened. "Sources say" is based on search-result summaries, which sometimes mixed up details. No card claim was taken from them without checking it against the card data.
- Every query was run and its most popular cards read. Less popular cards were not checked.
- The mapping from role to tag is my own. No source does this. Groups marked as judgement have no source behind them.
- EDHREC pages appear only as search results. Nothing was scraped and json.edhrec.com was not called.
- 29 searches were run, more than the 12-20 suggested.

## Themes

### Tokens (tokens)
- Sources: Makers, a few doublers, and payoffs: anthems and Overrun finishers. Doublers are weak without enough makers.
- Tags: repeatable-creature-tokens, token-increaser, synergy-token, synergy-token-creature, overrun, trumpet-blast, anthem, creature-count-matters, sweeper
- Weak or missing: Token makers is broad (1,433) because most token cards qualify.
- URLs: https://edhrec.com/articles/edhrec-guide-to-tokens-in-commander , https://edhrec.com/articles/deep-analysis-token , https://gamertagmythras.com/blog/magic-the-gathering/best-mtg-token-generators-commander , https://www.coolstuffinc.com/a/juliansison-seo-08262024-commander-staples-for-token-decks , https://blog.cardkingdom.com/commander-archetype-inspection-go-wide

### +1/+1 counters (plus-one-counters)
- Sources: Counter doublers plus payoffs. Card Kingdom notes proliferate is often not the best way to add +1/+1 counters, so it is last here.
- Tags: p1-p1-counters-matter, counter-doubler, counter-increaser, gives-p1-p1-counters-to-all, move-counters, repeatable-proliferate, pseudo-proliferate
- Weak or missing: No dedicated +1/+1 counters guide turned up; the payoff and move-counter groups are my judgement.
- URLs: https://edhrec.com/articles/mechanically-minded-proliferate , https://blog.cardkingdom.com/commander-archetype-inspection-proliferate/

### Artifacts (artifacts)
- Sources: Cost reducers are efficient because artifacts mostly cost generic mana; mass artifact removal is the risk.
- Tags: artifactfall, artifact-count-matters, cost-reducer-artifact, repeatable-artifact-tokens, repeatable-treasures, tutor-artifact, recursion-artifact, sacrifice-outlet-artifact, repeatable-sacrifice-outlet
- Weak or missing: Search results said nothing on affinity or improvise; included from the card data.
- URLs: https://edhrec.com/articles/?p=61596 , https://mtgdecks.net/Commander/staples/artifact--treasures

### Treasure (treasure)
- Sources: Cards that make and sacrifice Treasures, with artifact payoffs alongside.
- Tags: repeatable-treasures, synergy-treasure, artifactfall, token-increaser, sacrifice-matters
- Weak or missing: One-shot Treasure spells (such as Big Score) are not in the makers group.
- URLs: https://edhrec.com/articles/how-to-build-a-treasure-deck-in-edh , https://blog.cardkingdom.com/how-to-build-treasure-decks-in-commander/ , https://blog.cardkingdom.com/commander-archetype-inspection-treasure/

### Aristocrats (aristocrats)
- Sources: The clearest agreement of all: outlets, fodder, payoffs, with recursion to keep fodder coming.
- Tags: repeatable-sacrifice-outlet, sacrifice-outlet-creature, death-trigger, death-trigger-self, sacrifice-matters, recursion-self, multiple-bodies, splits-on-death, leaves-body-behind
- Weak or missing: "sacrifice" is an alias here, not a separate theme. Self-recurring creatures are capped at mana value 4 to remove the Eldrazi that shuffle back.
- URLs: https://edhrec.com/articles/edhrec-guide-to-aristocrats-in-commander , https://cloudflare.edhrec.com/articles/deep-analysis-aristocrats , https://draftsim.com/mtg-aristocrats/ , https://www.thegamer.com/magic-the-gathering-what-is-an-aristocrats-deck/ , https://geekydomain.com/blogs/guides/sacrifice-aristocrats-how-the-engine-works

### Reanimator (reanimator)
- Sources: Discard outlets or self-mill, reanimation spells, and large payoffs.
- Tags: reanimate-creature, mass-reanimation, tutor-to-graveyard, loot, discard-outlet, titan-trigger, evasion
- Weak or missing: Draw and discard is generic looting; Big targets is approximated by size because no tag marks good targets.
- URLs: https://edhrec.com/articles/edhrec-guide-to-reanimator-in-commander , https://draftsim.com/reanimator-commanders-edh/ , https://www.nerdleagues.com/blog/how-to-build-an-edh-reanimator-deck

### Self-mill (self-mill)
- Sources: Enablers (mostly blue and black) and payoffs that use a full graveyard; graveyard hate is the main risk.
- Tags: mill-self, repeatable-surveil, repeatable-mulch, mulch, cards-in-graveyard-matter, card-types-in-graveyard-matter, gives-castable-from-graveyard, repeatable-regrowth, leaving-graveyard-matters, leaves-graveyard-trigger
- Weak or missing: otag:mill-self includes surveil and mulch cards, which fits but makes the first group broad.
- URLs: https://draftsim.com/mtg-self-mill-commander/ , https://draftsim.com/edh-self-mill-deck/ , https://edhrec.com/articles/?p=62985

### Mill (mill)
- Sources: Hard with three 100-card opponents, so multipliers and a second plan (using their graveyards) matter; graveyard hate helps.
- Tags: mill-opponent, mill-exile, theft-cast, synergy-mill, alternate-win-condition, mill-each, reanimate-from-opponent, sweeper-graveyard
- Weak or missing: otag:synergy-mill also covers winning by emptying your own library, so alternate win conditions are excluded.
- URLs: https://edhrec.com/articles/milling-even-in-commander , https://draftsim.com/mtg-mill-commander/ , https://geekydomain.com/blogs/guides/mill-in-commander-how-it-works , https://www.nerdleagues.com/blog/is-mill-good-in-commander-a-honest-look

### Spellslinger (spellslinger)
- Sources: Cheap instants and sorceries, cast-or-copy payoffs, copy effects and cheap card draw.
- Tags: magecraft, synergy-instant, synergy-sorcery, cost-reducer-instant-sorcery, cost-reducer-instant, cost-reducer-sorcery, copy-spell, cantrip, regrowth-instant, regrowth-sorcery, demilich-effect
- Weak or missing: otag:magecraft alone is only 32 cards, so synergy-instant and synergy-sorcery are added.
- URLs: https://edhrec.com/articles/edhrec-guide-to-spellslinger-in-commander/ , https://blog.cardkingdom.com/spellslinger-commander-deck-building-guide/ , https://geekydomain.com/blogs/guides/spellslinger-winning-with-instants-and-sorceries

### Storm (storm)
- Sources: Cost reducers, rituals and cantrips, Treasure as extra mana, a recast effect such as Past in Flames, then a finisher.
- Tags: storm-like, storm-count-matters, second-spell-matters, ritual, full-refund, cost-reducer-instant-sorcery, cost-reducer-instant, cost-reducer-sorcery, cost-reducer-artifact, gives-castable-from-graveyard
- Weak or missing: Burst mana includes some land and free-spell refunds. The recast group also holds cards for permanents only.
- URLs: https://blog.cardkingdom.com/commander-archetype-inspection-storm/ , https://draftsim.com/mtg-storm-commanders/ , https://draftsim.com/prismari-the-inspiration-edh-deck/

### Lifegain (lifegain)
- Sources: Both sources and payoffs are needed; sources alone do nothing. Drain, soul sisters and lifelink are named repeatedly.
- Tags: lifegain-matters, soul-warden-ability, drain-life, repeatable-lifegain, gives-lifelink, your-life-total-matters
- Weak or missing: otag:lifegain (2,828) and repeatable-lifegain (1,613) were too broad to use alone.
- URLs: https://edhrec.com/articles/edhrec-guide-to-lifegain-in-commander , https://draftsim.com/mtg-lifegain-payoffs/ , https://draftsim.com/lifegain-commander-mtg/ , https://geekydomain.com/blogs/guides/lifegain-strategies-beyond-gaining-life

### Burn (burn)
- Sources: Pingers plus damage doublers, needed because three opponents start at 40.
- Tags: pinger, burn-player, damage-multiplier, damage-increaser, synergy-burn
- Weak or missing: Few problems. Overlaps heavily with group slug.
- URLs: https://draftsim.com/mtg-burn-commanders/ , https://edhrec.com/articles/?p=89413

### Group slug (group-slug)
- Sources: Many small hits to everyone adding up, with damage multipliers.
- Tags: group-slug, pinger, repeatable-lifegain, drain-life, burn-player-each, punisher, damage-multiplier, damage-increaser, opponent-life-loss-matters
- Weak or missing: otag:group-slug (907) also covers one-off effects, so it is limited to repeat damage and drain.
- URLs: https://draftsim.com/mtg-group-slug/ , https://draftsim.com/group-slug-edh-deck/ , https://edhrec.com/articles/making-a-group-slug-deck-with-neheb-the-eternal

### Ramp and big mana (ramp)
- Sources: My searches found almost no guide to a ramp or big-mana Commander deck.
- Tags: mana-increaser, land-ramp, removal, mana-dork, mana-rock, adds-multiple-mana, draw, burn-player, sweeper, tutor, multiple-bodies
- Weak or missing: Groups come from my own knowledge and the tags. Land ramp, mana creatures and mana artifacts suit many decks; mana multipliers and X spells are what make it a theme.
- URLs: https://draftsim.com/edh-archetypes/

### Stompy (stompy)
- Sources: Ramp into many creatures of power 7 or more.
- Tags: ferocious, power-matters-total, scales-with-power, removal-creature, tax, power-doubler, overrun
- Weak or missing: Only one article really covers it. otag:power-matters (1,635) was too broad; ferocious and scales-with-power used instead. Huge creatures is a plain power filter.
- URLs: https://edhrec.com/articles/how-to-make-a-sneak-commander-deck-with-tifa-martial-artist

### Voltron (voltron)
- Sources: Power, evasion and protection, usually through Equipment or Auras rather than both.
- Tags: synergy-equipment, synergy-aura, enlarge, gives-double-strike, cranial-plating, ethereal-armor, gives-unblockable, gives-stalking, gives-daunt, gives-hexproof, gives-shroud, gives-indestructible, gives-ward, gives-protection, synergy-solo-attack, exalted
- Weak or missing: Attacking alone is my addition.
- URLs: https://draftsim.com/voltron-edh-deck/ , https://edhrec.com/articles/zz/themes-voltron , https://geekydomain.com/blogs/guides/voltron-building-around-one-big-threat , https://www.coolstuffinc.com/a/nigelkurtz-seo-06202024-what-are-staples-for-voltron-decks-in-commander

### Equipment (equipment)
- Sources: Treated by sources as the safer half of voltron, since Equipment stays when the creature dies.
- Tags: synergy-equipment, quick-equip, cost-reducer-equip-ability, tutor-artifact-equipment, living-weapon, gives-evasion, protects-creature
- Weak or missing: No Equipment-only guide searched. otag:living-weapon covers all Equipment that brings its own creature, not just the keyword.
- URLs: https://draftsim.com/voltron-edh-deck/ , https://www.coolstuffinc.com/a/nigelkurtz-seo-06202024-what-are-staples-for-voltron-decks-in-commander

### Auras (auras)
- Sources: The other half of voltron; the weakness is losing Auras with the creature.
- Tags: synergy-aura, ethereal-armor, uril-ability, gives-evasion, protects-creature, bounceable-aura, transferrable-aura, perpetual-aura, tutor-enchantment-aura, reanimate-aura, regrowth-aura, cost-reducer-aura
- Weak or missing: No Aura-only guide searched. Bear and Hyena Umbra style protection is in the protect group.
- URLs: https://draftsim.com/voltron-edh-deck/ , https://edhrec.com/articles/?p=73809

### Landfall and lands matter (landfall)
- Sources: Extra land drops and fetch lands as enablers, payoffs on entry, and land recursion so drops are not wasted.
- Tags: landfall, extra-land, recursion-land, crucible-of-worlds, fetchland, land-count-matters
- Weak or missing: otag:lands-matter (653) is a loose parent and was not used. Count your lands includes some lands that only check land count.
- URLs: https://edhrec.com/articles/mechanically-minded-landfall , https://draftsim.com/mtg-best-landfall-cards/ , https://blog.cardkingdom.com/commander-archetype-inspection-lands/ , https://geekydomain.com/blogs/guides/landfall-how-the-engine-works-in-commander

### Enchantress (enchantress)
- Sources: Draw triggers on enchantments are the core; density of enchantments matters (one guide says 28-34).
- Tags: enchantment-engine, enchantmentfall, synergy-enchantment, cost-reducer-enchantment, tutor-enchantment, recursion-enchantment, repeatable-enchantment-tokens, pillowfort, tax-attack, cost-increaser, prevent-attack
- Weak or missing: There is no "enchantress" tag; enchantment-engine and enchantmentfall together do the job. Cloud Key appears because it can choose enchantments.
- URLs: https://edhrec.com/articles/deep-analysis-enchantress , https://draftsim.com/sythis-edh-deck/ , https://www.coolstuffinc.com/a/matthewlotti-seo-05232024-enchantress-staples-for-commander

### Blink (blink)
- Sources: Creatures worth re-entering first, then enough blink effects, then doublers such as Panharmonicon.
- Tags: flicker, trigger-doubler, draw, removal, tutor, rescue-creature, sweeper, creaturefall, typal
- Weak or missing: No tag marks enter abilities, so that group uses rules text plus draw, removal or tutor tags (1,050 cards). otag:trigger-doubler includes doublers unrelated to entering.
- URLs: https://edhrec.com/articles/deep-analysis-blink , https://edhrec.com/articles/archetypes-of-imagination-making-a-flicker-deck , https://blog.cardkingdom.com/what-makes-flicker-so-strong-in-commander/ , https://gamertagmythras.com/blog/magic-the-gathering/best-mtg-flicker-blink-commander

### Discard (discard)
- Sources: Repeated effects beat one-shot discard, as opponents refill; Waste Not style payoffs.
- Tags: discard, wheel, repeated-effect, per-player, discard-symmetrical, specter-ability, opponent-discard-matters, hate-empty-hand, rack-effect, self-discard-matters
- Weak or missing: Two ideas share the name (opponents discarding and discarding your own cards); the second is the last group.
- URLs: https://draftsim.com/mtg-discard-commander/ , https://blog.cardkingdom.com/what-makes-discard-so-strong-in-commander/ , https://edhrec.com/articles/?p=64392

### Wheels (wheels)
- Sources: Wheels plus punishers for both drawing and discarding.
- Tags: wheel, miniwheel, draw-hate, discard-matters, draw-matters, second-draw-matters
- Weak or missing: otag:wheel includes one-sided versions.
- URLs: https://draftsim.com/mtg-wheel-commanders/ , https://www.coolstuffinc.com/a/jasondookeran-seo-10152025-commander-stamples-for-wheels-decks , https://edhrec.com/articles/commander-showdown-xyris-vs-shabraz-vs-nekusar

### Card draw matters (card-draw)
- Sources: Not covered by its own search; draw payoffs appear in the wheels sources.
- Tags: draw-matters, hand-size-matters, hellbent, hate-full-hand, hate-empty-hand, hand-size-increase, burst-draw
- Weak or missing: The theme is sound but the groups are my judgement. Draw a lot at once is generic.
- URLs: https://draftsim.com/mtg-wheel-commanders/

### Stax and tax (stax)
- Sources: Taxes, limits and denial, delivered by hatebears, enchantments and artifacts; best at competitive tables.
- Tags: cost-increaser, cast-tax, prevent-cast, rule-of-law, casting-restriction, stasis, skip-untap-step, kismet-effect, lockdown-land, lockdown-permanent, prevent-activation, null-rod, hatebear
- Weak or missing: Mass land destruction (otag:mass-land-denial) left out on purpose, as many tables dislike it. otag:tax (653) was too broad: it includes Rhystic Study and Soul Warden. Some cast-limit cards only protect your own turn.
- URLs: https://edhrec.com/articles/edhrec-guide-to-cedh-stax , https://draftsim.com/stax-mtg/ , https://coolstuffinc.com/a/stephenjohnson-01302023-what-is-stax-in-commander , https://goonhammer.com/commander-102-resource-disparity-and-denial

### Pillow fort (pillow-fort)
- Sources: One-sided protection rather than slowing everyone.
- Tags: pillowfort, tax-attack, prevent-attack, fog, damage-prevention-you, spite-damage, aikido, hate-attacker, damage-prevention, attacking-matters
- Weak or missing: Prevent damage to you includes one-shot Fogs. otag:aikido was narrowed, since alone it returns Mana Drain.
- URLs: https://draftsim.com/?p=64110 , https://draftsim.com/?p=234166

### Group hug (group-hug)
- Sources: Everyone draws or ramps; most lists have no clear way to win.
- Tags: group-hug, repeatable-pure-draw, draw-engine, ramp, selective-group-hug, removal, counterspell-tuck, voting, divvy, draw-hate
- Weak or missing: otag:group-hug includes removal that gives the opponent something, so it is narrowed. The last group includes cards that are hardly friendly.
- URLs: https://draftsim.com/mtg-group-hug-edh/ , https://draftsim.com/?p=64110

### Forced combat (forced-combat)
- Sources: Goad as defense and removal at once; needs a separate way to win and is weak against decks that do not attack.
- Tags: force-attacker, attacking-matters-any, attacking-opponents-matters, synergy-goad, pillowfort
- Weak or missing: Thin: three groups, the last borrowed from pillow fort. Some goblins that must attack themselves appear in the first.
- URLs: https://draftsim.com/mtg-goad-cards/ , https://draftsim.com/mtg-goad-commander/ , https://edhrec.com/articles/?p=132940 , https://www.coolstuffinc.com/a/jasonalt-09292022-the-wrath-of-goad

### Control (control)
- Sources: Counterspells, board wipes, instant-speed removal, repeat card advantage and a real finisher.
- Tags: counterspell, sweeper, removal-creature, sweeper-one-sided, pure-draw, cantrip, repeatable-removal, removal-destroy
- Weak or missing: Close to a whole-deck label; kept because its roles are distinct.
- URLs: https://draftsim.com/mtg-control-deck/ , https://draftsim.com/mtg-control-commander/ , https://geekydomain.com/blogs/guides/mtg-control-commander-guide , https://draftsim.com/edh-how-many-counterspells/

### Infect and poison (infect)
- Sources: Ten poison counters, either by fast combat or slowly through proliferate.
- Tags: poisonous, poison-opponents, synergy-poison, synergy-toxic, gives-infect, gives-toxic, gains-infect, gives-poisonous, gives-unblockable
- Weak or missing: Poison sources includes a few cards that only sometimes give poison.
- URLs: https://edhrec.com/articles/deep-analysis-infect/ , https://draftsim.com/mtg-infect-commanders/ , https://mtgrocks.com/the-best-infect-cards-in-mtg-for-commander/

### Proliferate (proliferate)
- Sources: Works with many counter types, but stacking one type is more dangerous.
- Tags: counter-doubler, counter-increaser, p1-p1-counters-matter, charge-counters-matter, move-counters, share-counters
- Weak or missing: There is no general proliferate tag, only repeatable ones, so the keyword is used. Overlaps with three neighbors.
- URLs: https://edhrec.com/articles/mechanically-minded-proliferate , https://blog.cardkingdom.com/commander-archetype-inspection-proliferate/ , https://draftsim.com/mtg-best-proliferate-cards/

### Superfriends (superfriends)
- Sources: About 15-25 planeswalkers, proliferate, loyalty doublers and blockers to protect them.
- Tags: synergy-planeswalker, protects-planeswalker, counter-doubler, counter-increaser, p1-p1-counters-matter, tutor-planeswalker, recursion-planeswalker
- Weak or missing: synergy-planeswalker and recursion-planeswalker both include cards that only mention planeswalkers among other permanents (Mox Amber, Takenuma).
- URLs: https://edhrec.com/articles/deep-analysis-superfriends , https://draftsim.com/superfriends-commander-mtg/ , https://articles.starcitygames.com/magic-the-gathering/a-brief-guide-to-brewing-superfriends-in-commander/ , https://blog.cardkingdom.com/a-guide-to-atraxa-superfriends/

### Theft (theft)
- Sources: Permanent theft, or Threaten effects with sacrifice outlets.
- Tags: theft-creature, theft-cast, threaten, synergy-theft, free-sacrifice-outlet, sacrifice-outlet-creature
- Weak or missing: Theft payoffs is small (22). Theft-creature includes stealing from graveyards.
- URLs: https://draftsim.com/mtg-theft-commanders/ , https://blog.cardkingdom.com/sometimes-the-best-removal-in-commander-is-stealing/ , https://draftsim.com/?p=250621

### Clones and copies (clones)
- Sources: Flexible clones, and ways round the legend rule.
- Tags: clone, copy-creature, copy-token, multi-copy, copy-artifact, copy-enchantment, copy-land, copy-planeswalker, trigger-doubler, mirror-gallery
- Weak or missing: Only 7 cards turn off the legend rule (mirror-gallery), too few for a group, so they sit with trigger doublers.
- URLs: https://blog.cardkingdom.com/the-best-clones-in-commander/ , https://draftsim.com/clone-mtg/ , https://draftsim.com/mtg-legend-rule-doesnt-apply/ , https://edhrec.com/articles/in-the-margins-clone

### Extra combats (extra-combats)
- Sources: Extra combat phases, attack triggers, and mana made by attacking to keep paying for them.
- Tags: extra-combat-phase, combat-ramp, untapper-creature, extra-untap, curiosity, attack-trigger, attacking-matters, repeatable-creature-tokens
- Weak or missing: Untap your creatures includes single-target untap tricks.
- URLs: https://blog.cardkingdom.com/the-best-ways-to-take-extra-combats-in-commander/ , https://draftsim.com/mtg-extra-combat/ , https://edhrec.com/articles/mechanical-memories-extra-extra-attack-all-about-it

### Extra turns (extra-turns)
- Sources: Chained turns through recursion; some tables object to long ones.
- Tags: extra-turn, regrowth-instant, regrowth-sorcery, copy-sorcery
- Weak or missing: Narrow: about 54 cards in the main group. The other two groups are general spell support.
- URLs: https://draftsim.com/mtg-extra-turns/ , https://edhrec.com/articles/what-does-it-look-like-to-chain-extra-turns-in-commander , https://draftsim.com/mtg-extra-turn-commanders/

### Top of library matters (topdeck)
- Sources: My search mostly returned impulse-draw results, so support is thin.
- Tags: play-from-top, precognition-engine, future-sight-engine, top-matters, synergy-library-cast, brainstorm, restock-to-top, tutor-to-top, soothsaying, sneak-from-library, sneak-land
- Weak or missing: Groups are my judgement. Free plays from the library overlaps with cheat into play.
- URLs: https://draftsim.com/play-cards-from-exile-mtg/

### Cheat into play (cheat-into-play)
- Sources: Sneak Attack style effects, 7+ power creatures, ramp, and sacrifice outlets for creatures leaving anyway.
- Tags: sneak-creature, sneak-from-library, sneak-land, tutor-to-battlefield, tutor-creature, consult-onto-battlefield, polymorph
- Weak or missing: From your library includes ordinary creature tutors that put the creature into play.
- URLs: https://www.coolstuffinc.com/a/top-commanders-sneak-attack-06112026 , https://edhrec.com/articles/how-to-make-a-sneak-commander-deck-with-tifa-martial-artist

### Energy (energy)
- Sources: Energy makers and payoffs for spending it.
- Tags: energy-generator, counter-fuel-energy, energy-increaser, synergy-energy, repeatable-proliferate
- Weak or missing: Makers and spenders are nearly the same cards (135 and 121), so the theme is small. synergy-energy has 3 cards.
- URLs: https://draftsim.com/mtg-energy-commander/ , https://edhrec.com/articles/top-10-energy-payoffs/ , https://mtgrocks.com/best-mtg-energy-payoffs-for-commander/

### Vehicles (vehicles)
- Sources: Vehicles and the cards that reward crewing them. Card Kingdom says energy and Vehicles have no natural synergy; the related link is only for the few shared cards.
- Tags: synergy-vehicle, bring-your-own-crew, alternative-crewing, animate-vehicle, crewless-vehicle, recursion-artifact
- Weak or missing: A "crew" group based on tapped-creature tags was off-theme and dropped.
- URLs: https://draftsim.com/mtg-vehicle-commanders/ , https://draftsim.com/mtg-vehicles-and-crew/

### Cast from exile (cast-from-exile)
- Sources: Impulse draw as red card advantage, plus payoffs for casting from exile.
- Tags: synergy-exile-cast, impulsive-draw, castable-from-exile, gives-cascade
- Weak or missing: castable-from-exile also holds cards exiled by other means, so it is limited by keyword.
- URLs: https://draftsim.com/play-cards-from-exile-mtg/ , https://edhrec.com/articles/too-specific-top-10-path-from-exile , https://edhrec.com/articles/singleton-shmingleton-act-on-impulse

### Typal (typal)
- Sources: Cards that work for any type (Herald's Horn, Cavern of Souls), changelings, cost reducers and lords.
- Tags: typal-choose, typal-share, gives-changeling, cost-reducer-creature, affinity-for-creature-type
- Weak or missing: Lords for one type are not shown, as the theme is generic. Each type has its own tag (typal-elf, typal-zombie and so on) that a later page could use. Cost cutters includes some single-type cards.
- URLs: https://draftsim.com/mtg-tribal-support-cards/ , https://blog.cardkingdom.com/the-secret-to-building-a-good-typal-deck/ , https://edhrec.com/articles/the-top-10-lords-in-commander , https://mtgrocks.com/the-mtg-best-changeling-cards-for-commander/

## Left out

- Midrange, goodstuff, aggro, combo and tempo: describe a deck's pace or how it wins, not what its cards do. Aggro's card-level parts are in tokens, stompy and extra combats.
- Chaos: named in archetype lists, but its cards share randomness rather than a role.
- Single creature types: one theme each would swamp the page; typal covers the generic support.
- Sacrifice: same cards as aristocrats, so it is an alias.
- Legends matter, -1/-1 counters, Food, Clues, dice, coin flips, morphs, high toughness, cycling: all have usable tags and could be added. They are narrower, and I did not research them.

## General archetype sources

- https://draftsim.com/edh-archetypes/
- https://playgroup.gg/commander/archetypes
- https://edhrec.com/articles/?p=85511
- https://www.coolstuffinc.com/a/types-of-decks-in-commander-06232026
- https://www.mtgsalvation.com/forums/the-game/commander-edh/806251-all-the-commander-edh-deck-archetypes-and-themes
