import volutesRoses from '../../images for 3d nails/volutes-roses.png?url';
import jadeDore from '../../images for 3d nails/jade-dore.png?url';
import tribalNoir from '../../images for 3d nails/tribal-noir.png?url';
import aquarellePastel from '../../images for 3d nails/aquarelle-pastel.png?url';
import fantomesPop from '../../images for 3d nails/fantomes-pop.png?url';

export interface NailDesign {
  id: string;
  name: string;
  image: string;
  title: string;
  subtitle: string;
  bgTint: string; // subtle background tint matching the design
  /**
   * Surface treatment on the 3D mesh. 'gloss' is the standard gel top coat;
   * 'chrome' turns the whole nail metallic and is only right for designs whose
   * entire surface is a mirror finish.
   */
  finish?: 'gloss' | 'chrome';
  textureCrop: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
  };
}

export const nailDesigns: NailDesign[] = [
  {
    id: 'volutes-roses',
    name: 'Pink Swirl',
    image: volutesRoses,
    title: 'Volutes Roses',
    subtitle: 'Des arabesques rose vif dessinées à main levée sur une base nacrée.',
    bgTint: 'radial-gradient(ellipse at 65% 45%, rgba(248,190,205,0.45) 0%, rgba(253,251,247,1) 70%)',
    textureCrop: { x: 0, y: 0, width: 1, height: 1 },
  },
  {
    id: 'jade-dore',
    name: 'Jade & Gold',
    image: jadeDore,
    title: 'Jade & Or',
    subtitle: 'Un cœur de marbre jade cerné d\'or et rehaussé de perles nacrées.',
    bgTint: 'radial-gradient(ellipse at 65% 45%, rgba(210,213,180,0.48) 0%, rgba(253,251,247,1) 70%)',
    textureCrop: { x: 0, y: 0, width: 1, height: 1 },
  },
  {
    id: 'tribal-noir',
    name: 'Black Tribal',
    image: tribalNoir,
    title: 'Tribal Noir',
    subtitle: 'Des flammes graphiques laquées de noir sur un nude d\'une pureté absolue.',
    bgTint: 'radial-gradient(ellipse at 65% 45%, rgba(226,214,208,0.5) 0%, rgba(253,251,247,1) 70%)',
    textureCrop: { x: 0, y: 0, width: 1, height: 1 },
  },
  {
    id: 'aquarelle-pastel',
    name: 'Watercolour',
    image: aquarellePastel,
    title: 'Aquarelle',
    subtitle: 'Des pigments dilués qui se diffusent librement : aucun ongle n\'est identique.',
    bgTint: 'radial-gradient(ellipse at 65% 45%, rgba(245,190,205,0.46) 0%, rgba(253,251,247,1) 70%)',
    textureCrop: { x: 0, y: 0, width: 1, height: 1 },
  },
  {
    id: 'fantomes-pop',
    name: 'Pop Ghosts',
    image: fantomesPop,
    title: 'Fantômes Pop',
    subtitle: 'Des petits fantômes espiègles et une french vache noire et blanche.',
    bgTint: 'radial-gradient(ellipse at 65% 45%, rgba(240,206,203,0.5) 0%, rgba(253,251,247,1) 70%)',
    textureCrop: { x: 0, y: 0, width: 1, height: 1 },
  },
];
