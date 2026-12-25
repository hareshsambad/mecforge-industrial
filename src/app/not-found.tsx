import Link from "next/link";
import { SiteChrome } from "@/components/SiteChrome";
export default function NotFound() {
  return <SiteChrome><section className="sec sec-alu sec-top"><div className="wrap"><div className="sec-head"><h1>This page does not exist</h1><p>The link may be old. The pistons are all in one place.</p></div><Link className="btn btn-main btn-big" href="/pistons">See our pistons</Link></div></section></SiteChrome>;
}
