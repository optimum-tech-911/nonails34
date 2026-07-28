import { siteImages } from './siteImages';

export const galleryCategories = [
  'Tous',
  'French',
  'Nude & naturel',
  'Chrome & reflets',
  'Nail art',
  '3D & bijoux',
];

export interface GalleryItem {
  id: number;
  src: string;
  /** Short name shown on the card and in the lightbox. */
  title: string;
  /** A sentence or two on what the pose actually involves. */
  description: string;
  /** Screen-reader description of the photo itself. */
  alt: string;
  category: string;
}

export const gallery: GalleryItem[] = [
  {
    id: 1,
    src: siteImages.perleNacree,
    title: 'Perle Nacrée',
    description:
      "L'effet « glazed » : un voile chromé nacré posé sur une base rosée. Très discret à la lumière du jour, franchement irisé dès que la main bouge.",
    alt: 'Ongles amande nacrés rose perle sur soie crème',
    category: 'Chrome & reflets',
  },
  {
    id: 2,
    src: siteImages.frenchFuchsia,
    title: 'French Fuchsia',
    description:
      'La french revisitée en rose vif, sur ongles courts et arrondis. Les petites fleurs sont posées une à une au pinceau.',
    alt: 'French manucure fuchsia avec petites fleurs sur ongles courts',
    category: 'French',
  },
  {
    id: 3,
    src: siteImages.stilettoNoirStrass,
    title: 'Stiletto Noir & Strass',
    description:
      "Base noire laquée, marbrure émeraude et pierres serties une à une. Comptez environ trois heures : c'est une pose qu'on ne bâcle pas.",
    alt: 'Ongles stiletto noirs et émeraude ornés de strass et de bijoux argentés',
    category: '3D & bijoux',
  },
  {
    id: 4,
    src: siteImages.frenchManicure,
    title: 'French Moderne',
    description:
      'La french classique, remise au goût du jour : ligne fine, bord net, et une base rosée qui reste naturelle.',
    alt: 'French manucure moderne à la ligne blanche fine',
    category: 'French',
  },
  {
    id: 5,
    src: siteImages.margueritesPastel,
    title: 'Marguerites Beurre Frais',
    description:
      'Un jaune tendre en amande longue, avec deux ongles nude semés de marguerites peintes à main levée. Notre pose préférée du printemps.',
    alt: 'Ongles amande jaune pastel avec marguerites peintes sur ongles nude',
    category: 'Nail art',
  },
  {
    id: 6,
    src: siteImages.chromeManicure,
    title: 'Chrome Miroir',
    description:
      "Un véritable effet miroir, obtenu en frottant le pigment chromé sur le gel encore frais. Il faut une base parfaitement lisse, sinon tout se voit.",
    alt: 'Manucure chrome effet miroir',
    category: 'Chrome & reflets',
  },
  {
    id: 7,
    src: siteImages.lagonFleur3d,
    title: 'Lagon & Fleur 3D',
    description:
      "Une french turquoise en dégradé, avec une fleur sculptée en relief dans le gel. Pensée pour les vacances : elle tient tout l'été.",
    alt: 'French turquoise dégradée avec fleur sculptée en 3D, en bord de mer',
    category: '3D & bijoux',
  },
  {
    id: 8,
    src: siteImages.nudeManicure,
    title: 'Nude Lumineux',
    description:
      "Un nude qui se fond avec la peau. C'est notre pose la plus demandée, celle qui va avec absolument tout.",
    alt: 'Ongles nude élégants et lumineux',
    category: 'Nude & naturel',
  },
  {
    id: 9,
    src: siteImages.emeraudeCuivre,
    title: 'Émeraude & Cuivre',
    description:
      'Vert mat, cuivre pailleté et lignes noires façon peau de serpent. Tout le plaisir est dans le contraste entre le mat et le brillant.',
    alt: 'Ongles vert émeraude mat et cuivre avec motifs animaliers noirs',
    category: 'Nail art',
  },
  {
    id: 10,
    src: siteImages.cameleonPrune,
    title: 'Caméléon Prune',
    description:
      "Un chrome qui passe du prune au doré selon l'angle, avec un ongle blanc et ses flammes vertes en accent. Impossible à photographier deux fois pareil.",
    alt: 'Ongles chrome caméléon prune et doré avec ongle blanc à flammes',
    category: 'Chrome & reflets',
  },
  {
    id: 11,
    src: siteImages.marbleManicure,
    title: 'Marbre Blanc',
    description:
      'Des veines dessinées une à une, comme dans la pierre. Deux mains ne sont jamais tout à fait identiques.',
    alt: 'Nail art marbré blanc et gris',
    category: 'Nail art',
  },
  {
    id: 12,
    src: siteImages.feuilleOrTurquoise,
    title: "Feuille d'Or & Turquoise",
    description:
      "Des éclats de feuille métallique déposés à la pince sur une base blanc laiteux. Chaque ongle est unique — on ne peut pas le refaire à l'identique.",
    alt: 'Ongles blanc laiteux avec éclats de feuille turquoise et dorée',
    category: 'Nail art',
  },
  {
    id: 13,
    src: siteImages.softNudeManicure,
    title: 'Nude Amande Longue',
    description:
      'Des amandes allongées dans un nude tout en douceur. Élégant au quotidien, et ça allonge visiblement la main.',
    alt: 'Ongles longs en amande dans un nude doux',
    category: 'Nude & naturel',
  },
  {
    id: 14,
    src: siteImages.mangaSurMesure,
    title: 'Manga sur Mesure',
    description:
      "Vos personnages préférés peints à la main, ongle par ongle. Apportez votre référence et on la dessine : c'est souvent la demande la plus amusante du mois.",
    alt: 'Ongles ballerine bleu nuit peints à la main, inspiration manga',
    category: 'Nail art',
  },
  {
    id: 15,
    src: siteImages.goldDetailManicure,
    title: 'Détails Dorés',
    description:
      "Quelques touches d'or fin sur une base neutre. Le détail discret qui change tout, sans jamais en faire trop.",
    alt: 'Manucure nude aux détails dorés',
    category: 'Nail art',
  },
  {
    id: 16,
    src: siteImages.noelPainEpices,
    title: "Noël & Pain d'Épices",
    description:
      'Flocon en relief et petits biscuits sculptés dans le gel. Les créations de saison arrivent chaque année à partir de novembre.',
    alt: 'Ongles de Noël rouge à flocon et biscuits de pain d’épices en relief',
    category: '3D & bijoux',
  },
  {
    id: 17,
    src: siteImages.lineArtManicure,
    title: 'Lignes Libres',
    description:
      'Des traits fins tracés à main levée, sans repère ni pochoir. Minimaliste, mais jamais tout à fait sage.',
    alt: 'Nail art abstrait aux lignes fines',
    category: 'Nail art',
  },
];
