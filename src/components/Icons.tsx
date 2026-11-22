import {
  Wallet, Sparkles, Home, Building2, TentTree, Leaf, Waves, Triangle, Ticket, Map, TrendingUp, LayoutGrid,
  Wifi, ParkingCircle, Snowflake, Flame, Bath, Droplets, Beef, Thermometer, CookingPot, Tv, Sailboat, TreePine,
  PawPrint, WashingMachine, Umbrella, Trees, type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICON: Record<string, LucideIcon> = { Wallet, Sparkles, Home, Building2, TentTree, Leaf, Waves, Triangle, Ticket, Map, TrendingUp, LayoutGrid };
export const AMENITY_ICON: Record<string, LucideIcon> = {
  wifi: Wifi, parking: ParkingCircle, ac: Snowflake, heating: Flame, pool: Waves, jacuzzi: Bath, hotspring: Droplets,
  barbecue: Beef, fireplace: Flame, sauna: Thermometer, kitchen: CookingPot, tv: Tv, sea_view: Sailboat,
  forest_view: TreePine, pets: PawPrint, washer: WashingMachine, gazebo: Umbrella, playground: Trees,
};
