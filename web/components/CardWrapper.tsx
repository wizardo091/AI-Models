import { CardWrapperProps } from "@/app/types/CardWrapperType";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";

function CardWrapper({
  title,
  description,
  isHovered,
  Icon,
}: CardWrapperProps) {
  function selectBackground(CardTitle: string) {
    if (CardTitle === "PacaChat") return "bg-chat";
    if (CardTitle === "PacaMarket") return "bg-market";
    if (CardTitle === "PacaLab") return "bg-lab";
    if (CardTitle === "PacaLaunch") return "bg-launch";
  }
  return (
    <div>
      {isHovered ? (
        <div className="rounded-[8px] cursor-pointer bg-custom-gradient p-[2px]">
          <div className="backdrop-blur-[12%]  bg-[url('/card-bg.png')] bg-cover rounded-[8px] p-[2px] bg-[#000]">
            <Card className="h-[320px] w-[310px] backdrop-blur-[6px] border-none bg-transparent rounded-[8px]">
              <CardHeader className="pb-1">
                <CardTitle>
                  <img src={Icon} alt="Icon" className="h-[72px] w-[72px]" />
                </CardTitle>
                <CardDescription className="font-bold text-[30px] text-[#fff]">
                  {title}
                </CardDescription>
              </CardHeader>
              <CardContent className="font-normal text-[16px] text-[#FFFFFF80]">
                {description}
              </CardContent>
              <CardFooter className="flex justify-between">
                <img
                  src="/right-arrow-multicolor.svg"
                  alt="Arrow"
                  className="h-6"
                />
              </CardFooter>
            </Card>
          </div>
        </div>
      ) : (
        <div className={`background-image-div ${selectBackground(title)}`}>
          <div
            className={`    rounded-[8px] cursor-pointer bg-cover bg-center   border-[#FFFFFF33] border-[3px] backdrop-blur-[12%] `}
          >
            <Card className="h-[320px] w-[310px] backdrop-blur-[6px] border-none bg-transparent rounded-[8px]">
              <CardHeader className="pb-1">
                <CardTitle>
                  <img src={Icon} alt="Icon" className="h-[72px] w-[72px]" />
                </CardTitle>
                <CardDescription className="font-bold text-[30px] text-[#fff]">
                  {title}
                </CardDescription>
              </CardHeader>
              <CardContent className="font-normal text-[16px] text-[#FFFFFF80]">
                {description}
              </CardContent>
              <CardFooter className="flex justify-between">
                <img
                  src="/right-arrow-normal.svg"
                  alt="Arrow"
                  className="h-6"
                />
              </CardFooter>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

export default CardWrapper;
