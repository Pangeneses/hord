export enum RoleEnum {
  Guest = 'Guest',
  Admin = 'Admin',
  Baphomet = 'Baphomet',
}

export enum DocumentEnum {
  User = 'User',
  Article = 'Article',
  Gallery = 'Gallery',
  Video = 'Video',
  Stream = 'Stream',
  Album = 'Album',
  Shop = 'Shop',
  Other = 'Other',
}

export enum CategoryEnum {
  All = 'All',
  Social = 'Social',
  Arts = 'Arts',
  Music = 'Music',
  Entertainment = 'Entertainment',
  News = 'News',
  Academia = 'Academia',
  Science = 'Science',
  Shop = 'Shop',
  Pangeneses = 'Pangeneses',
}

export enum AllEnum {
  All = 'All',
}

export enum SocialEnum {
  All = 'All',
  Parties = 'Parties',
  Concerts = 'Concerts',
  Events = 'Events',
  MeetUps = 'Meet Ups',
  Holy = 'Holy',
  Holiday = 'Holiday',
  Wedding = 'Wedding',
  Scenic = 'Scenic',
}

export enum ArtsEnum {
  All = 'All',
  Theater = 'Theater',
  FineArt = 'Fine Art',
  ArtHistory = 'Art History',
  Literature = 'Literature',
  Crafting = 'Crafting',
  Photography = 'Photography',
}

export enum MusicEnum {
  All = 'All',

  // Classical / Stage / Score
  Classical = 'Classical',
  Opera = 'Opera',
  Stage = 'Stage',
  Soundtrack = 'Soundtrack',
  Score = 'Score',
  Orchestral = 'Orchestral',
  Choral = 'Choral',

  // Jazz / Blues
  Jazz = 'Jazz',
  Blues = 'Blues',
  Soul = 'Soul',
  Funk = 'Funk',

  // Pop
  Pop = 'Pop',
  SynthPop = 'SynthPop',
  KPop = 'KPop',

  // Electronic
  EDM = 'EDM',
  House = 'House',
  Techno = 'Techno',
  Trance = 'Trance',
  DrumAndBass = 'DrumAndBass',
  Dubstep = 'Dubstep',
  Ambient = 'Ambient',
  Synthwave = 'Synthwave',
  Industrial = 'Industrial',

  // Hip-Hop / Urban
  HipHop = 'HipHop',
  Rap = 'Rap',
  Trap = 'Trap',
  RnB = 'RnB',

  // Folk / World
  Folk = 'Folk',
  Country = 'Country',
  World = 'World',
  Reggae = 'Reggae',
  Latin = 'Latin',

  // Rock / Metal
  Rock = 'Rock',
  Alternative = 'Alternative',
  Indie = 'Indie',
  Punk = 'Punk',
  Metal = 'Metal',
  HardRock = 'HardRock',
  ProgressiveRock = 'ProgressiveRock',
  ProgressiveMetal = 'ProgressiveMetal',

  // Experimental
  Experimental = 'Experimental',
  AvantGarde = 'AvantGarde',
  Noise = 'Noise',
  SoundArt = 'SoundArt',
}

export enum EntertainmentEnum {
  All = 'All',
  Film = 'Film',
  TV = 'TV',
  Comedy = 'Comedy',
  Gaming = 'Gaming',
  Sports = 'Sports',
  Cooking = 'Cooking',
}

export enum NewsEnum {
  All = 'All',
  LocalNews = 'Local News',
  GlobalNews = 'Global News',
  Business = 'Business',
  Economics = 'Economics',
  Law = 'Law',
  PoliticalSci = 'Political Science',
  SocialSci = 'Social Science',
  DataSci = 'Data Science',
}

export enum AcademiaEnum {
  All = 'All',
  Philosophy = 'Philosophy',
  Theology = 'Theology',
  History = 'History',
  Archeology = 'Archeology',
  Anthropology = 'Anthropology',
  Languages = 'Languages',
  Pedagogy = 'Pedagogy',
  Trades = 'Trades',
}

export enum ScienceEnum {
  All = 'All',
  Medicine = 'Medicine',
  Biology = 'Biology',
  Chemistry = 'Chemistry',
  Physics = 'Physics',
  Math = 'Math',
  Climatology = 'Climatology',
  Astronomy = 'Astronomy',
  MechanicalEng = 'Mechanical Engineering',
  ElectricalEng = 'Electrical Engineering',
  SoftwareEng = 'Software Engineering',
}

export enum ShopEnum {
  All = 'All',
  Fashion = 'Fashion',
  Fragrance = 'Fragrance',
  Cosmetics = 'Cosmetics',
  Couture = 'Couture',
  Furniture = 'Furniture',
  LiveEvents = 'Live Events',
  Software = 'Software',
  HoRD = 'House of Red Dragon',
}

export enum Pangeneses {
  All = 'All',
  ReDS = 'Red Dragon Society',
  HoRD = 'House of Red Dragon',
  Pangeneses = 'Pangeneses',
}

export type SubcategoryEnum =
  | AllEnum
  | NewsEnum
  | SocialEnum
  | MusicEnum
  | ArtsEnum
  | EntertainmentEnum
  | ScienceEnum
  | AcademiaEnum
  | ShopEnum
  | Pangeneses;

export type CategoryFilter = {
  category: CategoryEnum;
  subcategory: SubcategoryEnum;
};

export interface ListViewLeaf {
  id: string;
  label: string;
  draft: boolean;
}

export interface ListViewStem {
  id: string;
  label: string;
  children: (ListViewStem | ListViewLeaf)[];
}

export type ListViewNode = ListViewStem | ListViewLeaf;

export function isStem(node: ListViewNode): node is ListViewStem {
  return Array.isArray((node as any).children);
}

const enumToStems = (enumObj: object, parentId: string): ListViewStem[] =>
  Object.entries(enumObj).map(([k, v]) => ({ id: `${parentId}:${k}`, label: v, children: [] }));

export const categoryTree: ListViewStem[] = [
  { id: CategoryEnum.All, label: 'All', children: [] },
  {
    id: CategoryEnum.Social,
    label: 'Social',
    children: enumToStems(SocialEnum, CategoryEnum.Social),
  },
  { id: CategoryEnum.Arts, label: 'Arts', children: enumToStems(ArtsEnum, CategoryEnum.Arts) },
  { id: CategoryEnum.Music, label: 'Music', children: enumToStems(MusicEnum, CategoryEnum.Music) },
  {
    id: CategoryEnum.Entertainment,
    label: 'Entertainment',
    children: enumToStems(EntertainmentEnum, CategoryEnum.Entertainment),
  },
  { id: CategoryEnum.News, label: 'News', children: enumToStems(NewsEnum, CategoryEnum.News) },
  {
    id: CategoryEnum.Academia,
    label: 'Academia',
    children: enumToStems(AcademiaEnum, CategoryEnum.Academia),
  },
  {
    id: CategoryEnum.Science,
    label: 'Science',
    children: enumToStems(ScienceEnum, CategoryEnum.Science),
  },
  { id: CategoryEnum.Shop, label: 'Shop', children: enumToStems(ShopEnum, CategoryEnum.Shop) },
  {
    id: CategoryEnum.Pangeneses,
    label: 'Pangeneses',
    children: enumToStems(Pangeneses, CategoryEnum.Pangeneses),
  },
];

export const appendLeaf = (
  tree: ListViewStem[],
  categoryId: string,
  subcategoryId: string,
  leaf: ListViewLeaf,
): ListViewStem[] =>
  tree.map((stem) =>
    stem.id !== categoryId
      ? stem
      : !subcategoryId
        ? { ...stem, children: [...stem.children, leaf] }
        : {
            ...stem,
            children: stem.children.map((child) =>
              isStem(child) && child.id === subcategoryId
                ? { ...child, children: [...child.children, leaf] }
                : child,
            ),
          },
  );
