Lang.more('fr', {
  chapters: ['Village des débutants'],
  floors: [
    ['Panneau du village', '« Bienvenue au village des débutants. » Merci, je suis pressé.'], ['Poulailler', 'Je n’ai pas touché à vos poules. Pas aujourd’hui.'], ['Terrain d’essai', 'Même les épouvantails lèvent les mains. Malin.'], ['Boutique de potions', 'Trois fois le prix ? Vous avez vu mes cornes, c’est ça ?'],
    ['Forge du village', 'Dix pièces l’épée en bois ? Et c’est moi, le méchant.'], ['Zone de tutoriel', '« Appuyez sur A pour attaquer. » C’est à MOI que tu expliques ça ?'], ['Porte du chef', 'Toute la file est là pour se plaindre qu’il parle trop.'], ['Mairie', 'Je cherche juste une clé. Passez les trois cents premières années.'],
  ],
  heroes: { h8: ['Chef du village', 'Longue histoire', 'Assieds-toi, mon petit. Je reprends depuis le début.'] },
  foes: {
    villager: ['Villageois', '« Quel beau temps aujourd’hui. » Il le dit trois mille fois par jour, même en plein déluge. La fourche est un accessoire. Merci de la laisser.'],
    chicken: ['Poule', 'Après des années de coups gratuits, elles ont enfin compris qu’elles étaient nombreuses. Touchez-en une, et toutes se souviendront de vous.'],
  },
  lore: { h8: 'Une seule réplique en quarante ans, et les aventuriers la passaient toujours. Aujourd’hui, il en a une deuxième. Impossible de l’arrêter.' },
  scenes: {
    st_7: ['Deuxième partie : enfermé dehors', 'Le Roi Démon descendit chercher son poulet à emporter. Derrière lui, la porte se ferma poliment. Sept serrures, toutes en parfait état.', 'À l’intérieur, six héros ronflaient. Seul le Héros au sang chaud l’avait suivi, dans l’espoir d’une bagarre.', '« Le double de la clé… Il y a trois cents ans, je crois l’avoir laissé au village des débutants. »'],
    st_8: ['Objets trouvés', 'Le chef ouvrit le registre des objets trouvés et tourna les pages pendant une heure. Il s’endormit deux fois.', '« Voilà. Une clé noire. Étiquette : au Roi Démon, ne pas toucher. On l’a envoyée à la guilde des aventuriers le mois dernier. »', 'Le Roi Démon demanda si c’était loin. Pas très loin, dit le chef. Mais il faut prendre un ticket.'],
    dr_1: ['Le jour du slime', 'Ce soir-là, le Roi Démon avala un poulet entier juste avant de se coucher. Il dormit mal.', 'Dans son rêve, il appela un dragon. Ce fut un slime qui sortit. Un très gros slime.', '« … Bon. Au moins, il était à moitié prix. »'],
  },
  dreams: { d1: ['Le jour du slime', 'Les monstres sont à moitié prix, mais peuvent se changer en slimes en sortant. Plus le monstre est cher, plus le slime est gros, et il se divise en deux une fois vaincu. Les aventuriers aussi peuvent y passer.', ['Pourquoi sont-ils tous verts ?', 'Les rats aussi sont des slimes. Logique.', 'C’est donc ça qui coulait du plafond. Des employés.', 'Au menu : de la gelée. Ne demandez pas le parfum.', 'L’égout est bouché. Le bouchon vient de me saluer.', 'Le slime a moisi, ou le moisi a slimé ?', 'La grille ne s’ouvre pas. Elle est trop molle.', 'Héros, tu marches sur mon collègue.']] },
  ui: { help: 'Appeler le locataire', helpTip: 'Le Héros au sang chaud se bat pour vous un moment', helpIn: 'Une bagarre ? J’arrive !', helpOut: 'À table, salut !', blob: 'Slimé !', cluck: 'COT COT !!', dream: 'Rêver', wake: 'Se réveiller', dreamCh: n => `Rêve ${n}`, dreamer: n => n + ' (en rêve)', dreamLock: 'À voir en rêve' },
});
