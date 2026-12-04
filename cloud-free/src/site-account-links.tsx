export function SiteAccountLinks({root="./",current}:{root?:string;current?:"vault"}){
 return <nav className="site-account-links" aria-label="冒險者快速導覽">
  <a href={root+"home.html"}>冒險首頁</a>
  {current!=="vault"&&<a href={root+"cloud-vault/"}>雲端角色庫</a>}
 </nav>;
}
