// Permanent achievement IDs double as title IDs. Goals use lifetime save records.
{
  const d=globalThis.IthraData
  const list=d.achievements={}
  function add(id,group,name,title,icon,metric,goal,objective){
    list[id]={group,name,title,icon,metric,goal,objective}
  }
  add('first','Combat','First blood','the Blooded','helm','kills',1,'Defeat a world enemy')
  add('hunter','Combat','A hundred hunts','Trail Hunter','ui-adventuring','kills',100,'Defeat 100 world enemies')
  add('veteran','Combat','Ten thousand fallen','the Unyielding','ui-adventuring','kills',10000,'Defeat 10,000 world enemies')
  add('boss','Combat','Off the throne','Kingsbane','seal','bosses',1,'Defeat a world boss')
  add('crowns','Combat','A crown from every land','Scourge of Aelvar','seal','bosses',Object.keys(d.zones).length,'Defeat a boss in every world zone')
  add('rare','Combat','Between the tracks','Rare Stalker','compass','rare',5,'Defeat five different tracked rares')
  add('roster','Combat','Three paths','the Many-Sided','helm','heroes',3,'Recruit all three heroes')
  for(const [id,title,art] of [['hollowdeep','Deepdelver','pick'],['belfry','Tidebreaker','ui-dungeons'],['moonfall','Starwatcher','rune-star'],['bellvault','Vaultbreaker','rune-core']]){
    const a=d.dungeons[id]
    add('clear_'+id,'Dungeons',a.badges?.[0][0]||a.name,title,art,id,1,'Clear '+a.name)
    add('master_'+id,'Dungeons',a.badges?.[1][0]||'Return to '+a.name,id==='bellvault'?'Keeper of the Keys':title+' Prime',art,id,10,'Clear '+a.name+' 10 times')
  }
  for(const [id,a] of Object.entries(d.dungeons))if(a.heroic){
    add(id,"Dungeons",a.name,a.title,"ui-dungeons",id,1,"Clear "+a.name)
    add(id+"_ten","Dungeons",a.foe.move.name,{hollowdeep:"Forgeborn",belfry:"Choirmaster",moonfall:"Astral Sovereign",bellvault:"Warden of Silence",cellar:"Ringbearer",court:"the Unsetting"}[a.heroic],"ui-trophy",id,10,"Clear "+a.name+" 10 times")
  }
  if(d.dungeons.cellar){
    add("clear_cellar","Dungeons","Tap the first cask","Cellarer","ui-dungeons","cellar",1,"Clear The Amber Cellar")
    add("master_cellar","Dungeons","Count the rings","Keeper of Rings","ui-dungeons","cellar",10,"Clear The Amber Cellar 10 times")
    add("sleep","Dungeons","Let her sleep","Friend of the Orchard","pet-cellar","cellar",50,"Clear The Amber Cellar 50 times")
  }
  if(d.dungeons.court){
    add("courtClear","Dungeons","Beyond sunset","Nightwatch","ui-dungeons","court",1,"Clear The Sunless Court")
    add("regent","Combat","The empty throne","Regent Slayer","helm","regent",1,"Defeat Aureth, the Last Regent")
    add("northroad","World","The Missing Sun","Dawnbringer","seal","northroad",4,"Claim all four Northroad seals")
  }
  add('silence','Dungeons','Silence below','Voice Below','pet-bellvault','bellvault',50,'Clear The Bellvault 50 times')
  add('depths','Dungeons','Leave no door closed','the Undaunted','ui-dungeons','clears',500,'Complete 500 dungeon runs')
  add('oath','World','A promise kept','Oathkeeper','scroll','quests',1,'Complete a quest')
  add('tales','World','Tales by the hearth','Chronicler','book','quests',20,'Complete 20 quests')
  add('seal','World','A place on the map','Pathfinder','compass','seals',1,'Claim a region seal')
  add('world','World','Across Aelvar','Farwalker','seal','seals',Object.keys(d.zones).length,'Claim every region seal')
  add('secret','World','Off the road','Seeker','compass','secrets',1,'Find a hidden landmark')
  add('allSecrets','World','No stone unturned','Keeper of Secrets','compass','secrets',Object.keys(d.provinces).length,'Discover every hidden landmark')
  add('craft','Professions','Learning the trade','Apprentice','anvil','work',25,'Complete 25 profession actions')
  add('maker','Professions','A lifetime of work','the Industrious','anvil','work',100000,'Complete 100,000 profession actions')
  add('rune','Professions','A lasting mark','Runebinder','rune-spire','bindings',1,'Bind a rune to a hero')
  const masters={mining:'Stoneheart',smithing:'Master Smith',fishing:'Tidemaster',cooking:'Hearth Chef',woodcutting:'Timberlord',carpentry:'Master Joiner',jewels:'Facet Keeper',herbalism:'Verdant Sage',alchemy:'Elixir Master',enchanting:'Veilbinder'}
  for(const [key,title] of Object.entries(masters)){
    const skill=d.skills[key]
    add('mastery_'+key,'Professions',skill.name+' mastery',title,'ui-'+key,'skill_'+key,skill.cap,'Reach '+skill.name+' level '+skill.cap)
  }
  add('allTrades','Professions','Ten trades, one master','Grand Artisan','ui-trophy','maxed',10,'Reach level 60 in all ten professions')
  add('order','Highmere','Signed and delivered','Guild Hand','scroll','orders',1,'Deliver a crafting order')
  add('orders','Highmere','A familiar face','Guild Factor','shop','orders',100,'Deliver 100 crafting orders')
  add('house','Highmere','A key of your own','of Highmere','ui-city','house',1,'Purchase Lantern Cottage')
  add('projects','Highmere','Built to last','Master Builder','anvil','built',Object.keys(d.hall.buildings).length,'Complete every home project')
  add('treasure','Discovery','A growing archive','Archivist','bag','items',100,'Discover 100 different items')
  add('legend','Discovery','Orange in the dark','the Fortunate','star','legendaries',1,'Discover a Legendary item')
  add('pet','Discovery','A little company','Beast Friend','pet-fishing','pets',1,'Befriend a companion')
  add('pack','Discovery','A crowded cottage','the Wildhearted','pet-mining','pets',5,'Befriend five companions')
}
