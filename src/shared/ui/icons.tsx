import {
  Bin,
  Check,
  ChevronDown,
  CirclePlay,
  Coins,
  Crown,
  Dice3,
  Dice6Horizontal,
  Eye,
  EyeOff,
  Footprints,
  Gamepad,
  Globe,
  Grid2x2,
  GridCircles,
  Hash,
  Info,
  Key,
  Link,
  Lock,
  LogOut,
  Paintbrush,
  Play,
  Plus,
  RefreshCcw,
  Scale,
  SlidersHorizontal,
  Store,
  Swords,
  Trophy,
  User,
  Users,
  Users3,
  type IconProps as KeylineIconProps,
} from '@keyline-icons/react'

export type IconProps = { size?: number }

function sharedIcon(Icon: (props: KeylineIconProps) => React.ReactNode) {
  return ({ size = 20 }: IconProps) => <Icon size={size} strokeWidth={1.8} aria-hidden />
}

export const IconPlay = sharedIcon(Dice6Horizontal)
export const IconUser = sharedIcon(User)
export const IconBrush = sharedIcon(Paintbrush)
export const IconCrown = sharedIcon(Crown)
export const IconPlayCircle = sharedIcon(CirclePlay)
export const IconSliders = sharedIcon(SlidersHorizontal)
export const IconChevron = sharedIcon(ChevronDown)
export const IconPlus = sharedIcon(Plus)
export const IconHash = sharedIcon(Hash)
export const IconPeople = sharedIcon(Users)
export const IconRefresh = sharedIcon(RefreshCcw)
export const IconLogout = sharedIcon(LogOut)
export const IconGrid = sharedIcon(Grid2x2)
export const IconDuel = sharedIcon(Swords)
export const IconPairs = sharedIcon(GridCircles)
export const IconTrio = sharedIcon(Users3)
export const IconGamepad = sharedIcon(Gamepad)
export const IconTrophy = sharedIcon(Trophy)
export const IconScale = sharedIcon(Scale)
export const IconDie = sharedIcon(Dice3)
export const IconRun = sharedIcon(Footprints)
export const IconLock = sharedIcon(Lock)
export const IconGlobe = sharedIcon(Globe)
export const IconKey = sharedIcon(Key)
export const IconInfo = sharedIcon(Info)
export const IconLink = sharedIcon(Link)
export const IconTrash = sharedIcon(Bin)
export const IconCoins = sharedIcon(Coins)
export const IconStore = sharedIcon(Store)
export const IconCheck = sharedIcon(Check)
export const IconEye = sharedIcon(Eye)
export const IconEyeOff = sharedIcon(EyeOff)
export const IconPlayTri = sharedIcon(Play)
