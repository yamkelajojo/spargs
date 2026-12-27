import { RiderIcon } from "@/icons/spargs/RiderIcon";
import { shared, type IconComponent } from "../adapt";

function rider(vehicle: "moto" | "car"): IconComponent {
  return function SpargsAppRider(props) {
    const { motion, ...rest } = shared(props);
    return <RiderIcon {...(rest as object)} vehicle={vehicle} treatment={props.treatment === "accent" || props.treatment === "duotone" ? props.treatment : "line"} motion={motion === "hover" || motion === "arrive" ? motion : undefined} />;
  };
}

export const Bike = /*#__PURE__*/ rider("moto");
export const Motorcycle = /*#__PURE__*/ rider("moto");
export const Car = /*#__PURE__*/ rider("car");
