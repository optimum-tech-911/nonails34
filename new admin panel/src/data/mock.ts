export type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled' | 'no-show'
export type PaymentStatus = 'paid' | 'deposit' | 'unpaid' | 'refunded'

export type Appointment = {
  id: string
  date: string
  time: string
  duration: number
  client: string
  clientId?: string
  initials: string
  service: string
  serviceId?: string
  staff: string
  staffId?: string
  price: number
  deposit?: number
  status: AppointmentStatus
  paymentStatus: PaymentStatus
  phone: string
  email?: string
  notes?: string
  source?: 'online' | 'phone' | 'walk-in' | 'internal'
}

export type Client = {
  id: string
  name: string
  initials: string
  phone: string
  email: string
  visits: number
  totalSpent: number
  lastVisit: string
  favoriteService: string
  nextAppointment?: string
  tags: string[]
  notes?: string
  birthday?: string
  noShows: number
  consentMarketing: boolean
  joinedAt: string
}

export type Message = {
  id: string
  sender: string
  initials: string
  subject: string
  preview: string
  body: string
  time: string
  unread: boolean
  starred?: boolean
  channel: 'email' | 'sms' | 'internal'
  clientId?: string
  direction?: 'incoming' | 'outgoing'
}

export type TeamMember = {
  id: string
  name: string
  initials: string
  role: string
  todayBookings: number
  weekRevenue: number
  occupancy: number
  specialties: string[]
  status: 'active' | 'away' | 'invited'
  email: string
  phone: string
  color: 'mauve' | 'sage' | 'sand'
  permissions: string[]
}

export type Service = {
  id: string
  name: string
  category: string
  duration: number
  price: number
  active: boolean
  bookings: number
  description: string
  deposit: number
  color: 'mauve' | 'sage' | 'sand' | 'rose'
}

export type InventoryItem = {
  id: string
  name: string
  brand: string
  category: string
  sku: string
  stock: number
  minimum: number
  unit: string
  purchasePrice: number
  retailPrice?: number
  supplier: string
  lastOrdered: string
  status: 'ok' | 'low' | 'out'
}

export type Transaction = {
  id: string
  client: string
  initials: string
  amount: number
  method: 'Carte' | 'Espèces' | 'Virement' | 'Lien de paiement'
  status: 'paid' | 'pending' | 'refunded'
  date: string
  time: string
  services: string[]
  staff: string
  tip?: number
}

export type ActivityItem = {
  id: string
  type: 'booking' | 'message' | 'payment' | 'stock' | 'client'
  title: string
  detail: string
  time: string
}

const pad = (value: number) => String(value).padStart(2, '0')
const isoLocal = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
export const demoToday = new Date()
export const dateOffsetISO = (days: number) => {
  const date = new Date(demoToday)
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return isoLocal(date)
}

export const appointments: Appointment[] = [
  {
    id: 'apt-001', date: dateOffsetISO(0), time: '09:30', duration: 90,
    client: 'Élodie Bernard', clientId: 'cl-001', initials: 'ÉB', service: 'Gel naturel', serviceId: 'sv-001', staff: 'Sarah Martin', staffId: 'tm-001',
    price: 62, deposit: 20, status: 'confirmed', paymentStatus: 'deposit', phone: '06 14 82 39 50', email: 'elodie.bernard@example.fr', source: 'online', notes: 'Forme amande, teinte nude rosée.'
  },
  {
    id: 'apt-002', date: dateOffsetISO(0), time: '11:15', duration: 120,
    client: 'Sofia Haddad', clientId: 'cl-002', initials: 'SH', service: 'Nail art sur mesure', serviceId: 'sv-002', staff: 'Sarah Martin', staffId: 'tm-001',
    price: 89, deposit: 30, status: 'confirmed', paymentStatus: 'deposit', phone: '06 72 11 48 03', email: 'sofia.haddad@example.fr', source: 'online', notes: 'Inspiration florale, apporter les références enregistrées.'
  },
  {
    id: 'apt-003', date: dateOffsetISO(0), time: '14:00', duration: 45,
    client: 'Nina Rossi', clientId: 'cl-003', initials: 'NR', service: 'Dépose & soin', serviceId: 'sv-006', staff: 'Camille Moreau', staffId: 'tm-002',
    price: 35, status: 'pending', paymentStatus: 'unpaid', phone: '06 33 82 10 76', email: 'nina.rossi@example.fr', source: 'phone'
  },
  {
    id: 'apt-004', date: dateOffsetISO(0), time: '15:30', duration: 120,
    client: 'Camille Dupont', clientId: 'cl-007', initials: 'CD', service: 'Nail art sur mesure', serviceId: 'sv-002', staff: 'Sarah Martin', staffId: 'tm-001',
    price: 94, status: 'confirmed', paymentStatus: 'unpaid', phone: '06 55 63 29 18', source: 'internal'
  },
  {
    id: 'apt-005', date: dateOffsetISO(1), time: '10:00', duration: 75,
    client: 'Lina Morel', clientId: 'cl-008', initials: 'LM', service: 'Renforcement naturel', serviceId: 'sv-003', staff: 'Camille Moreau', staffId: 'tm-002',
    price: 55, status: 'confirmed', paymentStatus: 'deposit', deposit: 15, phone: '06 82 91 44 37', source: 'online'
  },
  {
    id: 'apt-006', date: dateOffsetISO(1), time: '12:30', duration: 60,
    client: 'Maya Laurent', clientId: 'cl-004', initials: 'ML', service: 'Semi-permanent mains', serviceId: 'sv-004', staff: 'Inès Diallo', staffId: 'tm-003',
    price: 42, status: 'pending', paymentStatus: 'unpaid', phone: '06 21 64 03 99', source: 'online'
  },
  {
    id: 'apt-007', date: dateOffsetISO(1), time: '15:00', duration: 105,
    client: 'Aya Benali', clientId: 'cl-005', initials: 'AB', service: 'Extension gel', serviceId: 'sv-005', staff: 'Sarah Martin', staffId: 'tm-001',
    price: 79, status: 'confirmed', paymentStatus: 'paid', phone: '06 91 28 57 40', source: 'online'
  },
  {
    id: 'apt-008', date: dateOffsetISO(2), time: '09:00', duration: 45,
    client: 'Julie Martin', clientId: 'cl-006', initials: 'JM', service: 'Dépose & soin', serviceId: 'sv-006', staff: 'Camille Moreau', staffId: 'tm-002',
    price: 35, status: 'confirmed', paymentStatus: 'unpaid', phone: '06 44 59 21 77', source: 'phone'
  },
  {
    id: 'apt-009', date: dateOffsetISO(2), time: '11:00', duration: 60,
    client: 'Zoé Lefèvre', clientId: 'cl-009', initials: 'ZL', service: 'Semi-permanent mains', serviceId: 'sv-004', staff: 'Inès Diallo', staffId: 'tm-003',
    price: 42, status: 'confirmed', paymentStatus: 'deposit', deposit: 15, phone: '06 20 10 88 42', source: 'online'
  },
  {
    id: 'apt-010', date: dateOffsetISO(3), time: '13:30', duration: 90,
    client: 'Imane Bensaïd', clientId: 'cl-010', initials: 'IB', service: 'Gel naturel', serviceId: 'sv-001', staff: 'Sarah Martin', staffId: 'tm-001',
    price: 62, status: 'confirmed', paymentStatus: 'unpaid', phone: '06 19 73 24 85', source: 'walk-in'
  },
  {
    id: 'apt-011', date: dateOffsetISO(-1), time: '16:00', duration: 60,
    client: 'Louise Garnier', initials: 'LG', service: 'Semi-permanent mains', staff: 'Inès Diallo',
    price: 42, status: 'completed', paymentStatus: 'paid', phone: '06 99 42 22 10', source: 'online'
  },
]

export const clients: Client[] = [
  { id: 'cl-001', name: 'Élodie Bernard', initials: 'ÉB', phone: '06 14 82 39 50', email: 'elodie.bernard@example.fr', visits: 14, totalSpent: 862, lastVisit: 'il y a 3 semaines', favoriteService: 'Gel naturel', nextAppointment: 'Aujourd’hui, 09:30', tags: ['Fidèle', 'Nail art'], notes: 'Préfère les tons naturels et une forme amande courte.', birthday: '12 octobre', noShows: 0, consentMarketing: true, joinedAt: 'Mars 2024' },
  { id: 'cl-002', name: 'Sofia Haddad', initials: 'SH', phone: '06 72 11 48 03', email: 'sofia.haddad@example.fr', visits: 9, totalSpent: 711, lastVisit: 'il y a 4 semaines', favoriteService: 'Nail art sur mesure', nextAppointment: 'Aujourd’hui, 11:15', tags: ['Créative', 'VIP'], notes: 'Aime les créations éditoriales et les détails floraux.', birthday: '4 mars', noShows: 0, consentMarketing: true, joinedAt: 'Sept. 2024' },
  { id: 'cl-003', name: 'Nina Rossi', initials: 'NR', phone: '06 33 82 10 76', email: 'nina.rossi@example.fr', visits: 5, totalSpent: 268, lastVisit: 'il y a 6 semaines', favoriteService: 'Semi-permanent', nextAppointment: 'Aujourd’hui, 14:00', tags: ['À relancer'], noShows: 1, consentMarketing: false, joinedAt: 'Janv. 2025' },
  { id: 'cl-004', name: 'Maya Laurent', initials: 'ML', phone: '06 21 64 03 99', email: 'maya.laurent@example.fr', visits: 7, totalSpent: 403, lastVisit: 'il y a 8 jours', favoriteService: 'Renforcement naturel', nextAppointment: 'Demain, 12:30', tags: ['Régulière'], notes: 'Ongles sensibles. Éviter le limage trop appuyé.', birthday: '23 juillet', noShows: 0, consentMarketing: true, joinedAt: 'Nov. 2024' },
  { id: 'cl-005', name: 'Aya Benali', initials: 'AB', phone: '06 91 28 57 40', email: 'aya.benali@example.fr', visits: 3, totalSpent: 221, lastVisit: 'il y a 3 semaines', favoriteService: 'Extension gel', nextAppointment: 'Demain, 15:00', tags: ['Nouvelle cliente'], noShows: 0, consentMarketing: true, joinedAt: 'Avr. 2026' },
  { id: 'cl-006', name: 'Julie Martin', initials: 'JM', phone: '06 44 59 21 77', email: 'julie.martin@example.fr', visits: 11, totalSpent: 648, lastVisit: 'il y a 15 jours', favoriteService: 'Gel naturel', nextAppointment: 'Après-demain, 09:00', tags: ['Fidèle'], birthday: '16 décembre', noShows: 0, consentMarketing: true, joinedAt: 'Juin 2024' },
  { id: 'cl-007', name: 'Camille Dupont', initials: 'CD', phone: '06 55 63 29 18', email: 'camille.dupont@example.fr', visits: 8, totalSpent: 594, lastVisit: 'il y a 5 semaines', favoriteService: 'Nail art sur mesure', nextAppointment: 'Aujourd’hui, 15:30', tags: ['Nail art'], noShows: 0, consentMarketing: true, joinedAt: 'Févr. 2025' },
  { id: 'cl-008', name: 'Lina Morel', initials: 'LM', phone: '06 82 91 44 37', email: 'lina.morel@example.fr', visits: 4, totalSpent: 237, lastVisit: 'il y a 4 semaines', favoriteService: 'Renforcement naturel', nextAppointment: 'Demain, 10:00', tags: ['Régulière'], noShows: 0, consentMarketing: true, joinedAt: 'Août 2025' },
  { id: 'cl-009', name: 'Zoé Lefèvre', initials: 'ZL', phone: '06 20 10 88 42', email: 'zoe.lefevre@example.fr', visits: 2, totalSpent: 84, lastVisit: 'il y a 4 semaines', favoriteService: 'Semi-permanent mains', nextAppointment: 'Après-demain, 11:00', tags: ['Nouvelle cliente'], noShows: 0, consentMarketing: false, joinedAt: 'Mai 2026' },
  { id: 'cl-010', name: 'Imane Bensaïd', initials: 'IB', phone: '06 19 73 24 85', email: 'imane.bensaid@example.fr', visits: 6, totalSpent: 356, lastVisit: 'il y a 3 semaines', favoriteService: 'Gel naturel', nextAppointment: 'Dans 3 jours, 13:30', tags: ['Régulière'], noShows: 0, consentMarketing: true, joinedAt: 'Déc. 2024' },
]

export const messages: Message[] = [
  { id: 'msg-001', sender: 'Nina Rossi', initials: 'NR', subject: 'Confirmation du rendez-vous', preview: 'Bonjour, je voulais confirmer que je serai bien présente…', body: 'Bonjour, je voulais confirmer que je serai bien présente aujourd’hui à 14 h. Est-ce que la dépose inclut également un petit soin des cuticules ? Merci beaucoup.', time: '09:42', unread: true, starred: false, channel: 'email', clientId: 'cl-003', direction: 'incoming' },
  { id: 'msg-002', sender: 'Sofia Haddad', initials: 'SH', subject: 'Inspiration pour mon rendez-vous', preview: 'Je vous envoie les références dont nous avons parlé…', body: 'Bonjour Sarah, je vous envoie les références dont nous avons parlé. J’aimerais rester sur une base très naturelle avec quelques fleurs fines, sans trop charger. À tout à l’heure !', time: '08:17', unread: true, starred: true, channel: 'sms', clientId: 'cl-002', direction: 'incoming' },
  { id: 'msg-003', sender: 'Camille Moreau', initials: 'CM', subject: 'Stock base rubber', preview: 'Il reste deux flacons de la teinte rosée…', body: 'Il reste deux flacons de la teinte rosée et un seul de la transparente. Je peux préparer la commande fournisseur cet après-midi.', time: 'Hier', unread: false, starred: false, channel: 'internal', direction: 'incoming' },
  { id: 'msg-004', sender: 'Maya Laurent', initials: 'ML', subject: 'Décaler mon rendez-vous', preview: 'Est-ce possible de passer à 13 h au lieu de 12 h 30 ?', body: 'Bonjour, est-ce possible de passer à 13 h au lieu de 12 h 30 demain ? Je peux aussi venir à 12 h 45 si cela vous arrange davantage.', time: 'Hier', unread: false, starred: false, channel: 'email', clientId: 'cl-004', direction: 'incoming' },
  { id: 'msg-005', sender: 'Inès Diallo', initials: 'ID', subject: 'Disponibilités samedi', preview: 'Je peux finalement commencer à 8 h 30 samedi…', body: 'Je peux finalement commencer à 8 h 30 samedi si cela aide pour les demandes en attente. Je resterai disponible jusqu’à 17 h.', time: 'Mar.', unread: false, starred: false, channel: 'internal', direction: 'incoming' },
  { id: 'msg-006', sender: 'Julie Martin', initials: 'JM', subject: 'Choix de couleur', preview: 'Avez-vous reçu le nouveau bordeaux ?', body: 'Bonjour, avez-vous reçu le nouveau bordeaux dont vous aviez parlé sur Instagram ? J’aimerais le réserver pour mon prochain rendez-vous.', time: 'Lun.', unread: false, starred: false, channel: 'sms', clientId: 'cl-006', direction: 'incoming' },
]

export const team: TeamMember[] = [
  { id: 'tm-001', name: 'Sarah Martin', initials: 'SM', role: 'Fondatrice · Nail artist', todayBookings: 3, weekRevenue: 1380, occupancy: 86, specialties: ['Nail art', 'Gel', 'Extensions'], status: 'active', email: 'sarah@latelier.fr', phone: '06 18 42 11 05', color: 'mauve', permissions: ['Administration', 'Finance', 'Planning', 'Clientes'] },
  { id: 'tm-002', name: 'Camille Moreau', initials: 'CM', role: 'Prothésiste ongulaire', todayBookings: 1, weekRevenue: 940, occupancy: 74, specialties: ['Soins', 'Semi-permanent', 'Renforcement'], status: 'active', email: 'camille@latelier.fr', phone: '06 73 60 29 14', color: 'sage', permissions: ['Planning', 'Clientes', 'Stock'] },
  { id: 'tm-003', name: 'Inès Diallo', initials: 'ID', role: 'Nail artist junior', todayBookings: 0, weekRevenue: 510, occupancy: 61, specialties: ['Semi-permanent', 'Pédicure'], status: 'away', email: 'ines@latelier.fr', phone: '06 09 55 40 12', color: 'sand', permissions: ['Planning', 'Clientes'] },
]

export const services: Service[] = [
  { id: 'sv-001', name: 'Gel naturel', category: 'Gel', duration: 90, price: 62, active: true, bookings: 48, description: 'Construction fine, résistante et naturelle, finition couleur incluse.', deposit: 20, color: 'mauve' },
  { id: 'sv-002', name: 'Nail art sur mesure', category: 'Création', duration: 120, price: 89, active: true, bookings: 31, description: 'Création personnalisée préparée à partir des inspirations de la cliente.', deposit: 30, color: 'rose' },
  { id: 'sv-003', name: 'Renforcement naturel', category: 'Soin', duration: 75, price: 55, active: true, bookings: 39, description: 'Renforcement discret pour protéger et accompagner la pousse naturelle.', deposit: 15, color: 'sage' },
  { id: 'sv-004', name: 'Semi-permanent mains', category: 'Semi-permanent', duration: 60, price: 42, active: true, bookings: 57, description: 'Préparation complète, pose couleur et finition brillante.', deposit: 15, color: 'sand' },
  { id: 'sv-005', name: 'Extension gel', category: 'Gel', duration: 105, price: 79, active: true, bookings: 22, description: 'Extension personnalisée avec choix de la longueur et de la forme.', deposit: 25, color: 'mauve' },
  { id: 'sv-006', name: 'Dépose & soin', category: 'Soin', duration: 45, price: 35, active: true, bookings: 18, description: 'Dépose douce, mise en forme et soin nourrissant.', deposit: 0, color: 'sage' },
  { id: 'sv-007', name: 'Beauté des pieds', category: 'Pédicure', duration: 60, price: 49, active: false, bookings: 12, description: 'Soin esthétique complet et pose de couleur.', deposit: 15, color: 'sand' },
]

export const inventory: InventoryItem[] = [
  { id: 'inv-001', name: 'Base Rubber Nude Rosé', brand: 'Indigo Nails', category: 'Bases', sku: 'IND-BR-NR', stock: 2, minimum: 4, unit: 'flacons', purchasePrice: 12.9, supplier: 'Beauty Distribution', lastOrdered: '3 juil.', status: 'low' },
  { id: 'inv-002', name: 'Base Rubber Clear', brand: 'Indigo Nails', category: 'Bases', sku: 'IND-BR-CL', stock: 1, minimum: 3, unit: 'flacon', purchasePrice: 12.9, supplier: 'Beauty Distribution', lastOrdered: '3 juil.', status: 'low' },
  { id: 'inv-003', name: 'Top Coat No Wipe', brand: 'The GelBottle', category: 'Finitions', sku: 'TGB-TOP-NW', stock: 7, minimum: 3, unit: 'flacons', purchasePrice: 15.5, supplier: 'Nail Pro France', lastOrdered: '12 juin', status: 'ok' },
  { id: 'inv-004', name: 'Gel Builder Clear', brand: 'Victoria Vynn', category: 'Gels', sku: 'VV-BLD-CL', stock: 0, minimum: 2, unit: 'pot', purchasePrice: 18.4, supplier: 'Nail Pro France', lastOrdered: '28 juin', status: 'out' },
  { id: 'inv-005', name: 'Huile cuticules Jasmin', brand: 'Didier Lab', category: 'Soins', sku: 'DL-OIL-JAS', stock: 12, minimum: 5, unit: 'flacons', purchasePrice: 5.8, retailPrice: 14, supplier: 'Beauty Distribution', lastOrdered: '15 juin', status: 'ok' },
  { id: 'inv-006', name: 'Limes Zebra 180/180', brand: 'Staleks Pro', category: 'Consommables', sku: 'ST-FILE-180', stock: 34, minimum: 20, unit: 'unités', purchasePrice: 0.85, supplier: 'Pro Beauty Supply', lastOrdered: '9 juil.', status: 'ok' },
  { id: 'inv-007', name: 'Gants nitrile rose S', brand: 'Mercator', category: 'Hygiène', sku: 'MRC-GLV-S', stock: 3, minimum: 4, unit: 'boîtes', purchasePrice: 7.2, supplier: 'Pro Beauty Supply', lastOrdered: '9 juil.', status: 'low' },
  { id: 'inv-008', name: 'Vernis Bordeaux 841', brand: 'The GelBottle', category: 'Couleurs', sku: 'TGB-841', stock: 5, minimum: 2, unit: 'flacons', purchasePrice: 14.5, supplier: 'Nail Pro France', lastOrdered: '16 juil.', status: 'ok' },
]

export const transactions: Transaction[] = [
  { id: 'tr-001', client: 'Louise Garnier', initials: 'LG', amount: 46, method: 'Carte', status: 'paid', date: dateOffsetISO(-1), time: '17:04', services: ['Semi-permanent mains'], staff: 'Inès Diallo', tip: 4 },
  { id: 'tr-002', client: 'Julie Martin', initials: 'JM', amount: 35, method: 'Espèces', status: 'paid', date: dateOffsetISO(-2), time: '10:02', services: ['Dépose & soin'], staff: 'Camille Moreau' },
  { id: 'tr-003', client: 'Aya Benali', initials: 'AB', amount: 79, method: 'Lien de paiement', status: 'paid', date: dateOffsetISO(0), time: '08:10', services: ['Extension gel'], staff: 'Sarah Martin' },
  { id: 'tr-004', client: 'Maya Laurent', initials: 'ML', amount: 15, method: 'Carte', status: 'paid', date: dateOffsetISO(-3), time: '16:28', services: ['Acompte · Semi-permanent mains'], staff: 'Inès Diallo' },
  { id: 'tr-005', client: 'Nina Rossi', initials: 'NR', amount: 35, method: 'Carte', status: 'pending', date: dateOffsetISO(0), time: '14:45', services: ['Dépose & soin'], staff: 'Camille Moreau' },
]

export const revenueByMonth = [
  { label: 'Jan', value: 1870 }, { label: 'Fév', value: 2040 }, { label: 'Mar', value: 2260 },
  { label: 'Avr', value: 2140 }, { label: 'Mai', value: 2380 }, { label: 'Juin', value: 2460 }, { label: 'Juil', value: 2790 },
]

export const weeklyBookings = [
  { label: 'Lun', value: 7 }, { label: 'Mar', value: 8 }, { label: 'Mer', value: 10 },
  { label: 'Jeu', value: 6 }, { label: 'Ven', value: 12 }, { label: 'Sam', value: 14 },
]

export const activity: ActivityItem[] = [
  { id: 'act-001', type: 'booking', title: 'Nouveau rendez-vous en ligne', detail: 'Élodie Bernard · Gel naturel', time: 'il y a 12 min' },
  { id: 'act-002', type: 'message', title: 'Message reçu de Nina Rossi', detail: 'Question sur le soin après dépose', time: 'il y a 28 min' },
  { id: 'act-003', type: 'payment', title: 'Acompte encaissé', detail: 'Aya Benali · 25 €', time: 'il y a 1 h' },
  { id: 'act-004', type: 'stock', title: 'Stock faible détecté', detail: 'Base Rubber Clear · 1 flacon', time: 'il y a 2 h' },
  { id: 'act-005', type: 'client', title: 'Nouvelle cliente', detail: 'Imane Bensaïd a créé son profil', time: 'hier' },
]
