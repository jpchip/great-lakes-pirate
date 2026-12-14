/**
 * Period names for the new-captain screen: the "Generate" buttons pick a captain's name
 * that fits the chosen likeness's body, and a schooner's name. Pure, so tests can seed it.
 */

export type NameBody = 'male' | 'female';

export const MALE_GIVEN = [
  'Ole',
  'Martin',
  'Joseph',
  'Thomas',
  'Nils',
  'Henry',
  'Gustaf',
  'Patrick',
  'Antoine',
  'William',
  'Erik',
  'Johan',
  'Michael',
  'Louis',
  'Edward',
  'Anders',
  'Daniel',
  'Peter',
  'Matti',
  'August',
  'Hugh',
  'Jean',
  'Carl',
  'John',
  'Lars',
  'Franz',
  'George',
  'Walter',
  'Olaf',
  'Samuel',
] as const;

export const FEMALE_GIVEN = [
  'Ida',
  'Anna',
  'Margaret',
  'Elsie',
  'Marie',
  'Helga',
  'Bridget',
  'Clara',
  'Maren',
  'Ellen',
  'Sarah',
  'Katherine',
  'Louisa',
  'Ingrid',
  'Josephine',
  'Hannah',
  'Alma',
  'Emma',
  'Nora',
  'Sofia',
  'Mary',
  'Lena',
  'Agnes',
  'Eliza',
  'Johanna',
  'Matilda',
  'Annie',
  'Hilda',
  'Rose',
  'Thea',
] as const;

export const SURNAMES = [
  'Haugen',
  'Kelleher',
  'Bergquist',
  'Trudeau',
  'Lindqvist',
  'Garrity',
  'Ekdahl',
  'Doyle',
  'Cadotte',
  'Defaut',
  'Sorensen',
  'Maki',
  'Penhale',
  'Schroeder',
  'Nilsson',
  'Gagnon',
  'McCarthy',
  'Halvorsen',
  'Lahti',
  'Tremblay',
  'Olson',
  'Brennan',
  'Hartmann',
  'Larsen',
  'Pellow',
  'Dufresne',
  'Kowalski',
  'Johansen',
  'Fitzgerald',
  'Wiklund',
] as const;

export const SHIP_NAMES = [
  'Lizzie Bell',
  'Ida May',
  'Northern Belle',
  'Maggie Ross',
  'Hope',
  'Kittiwake',
  'Lottie Cooper',
  'Rouse Simmons',
  'Julia Dean',
  'Fanny Hooe',
  'Wave Crest',
  'Evening Star',
  'Mary Ann',
  'Sea Gull',
  'Bay State',
  'Clara Belle',
  'Nellie Ward',
  'Morning Light',
  'Four Brothers',
  'Silver Spray',
  'Annie Laurie',
  'Wanderer',
  'Good Intent',
  'Ellen Rose',
  'Pilgrim',
] as const;

const pickFrom = <T>(list: readonly T[], rand: () => number): T =>
  list[Math.min(list.length - 1, Math.floor(rand() * list.length))] as T;

/** A captain's name to suit the likeness's body ("Ida Bergquist" for a woman). */
export function generateCaptainName(body: NameBody, rand: () => number): string {
  const given = pickFrom(body === 'female' ? FEMALE_GIVEN : MALE_GIVEN, rand);
  return `${given} ${pickFrom(SURNAMES, rand)}`;
}

export function generateShipName(rand: () => number): string {
  return pickFrom(SHIP_NAMES, rand);
}
