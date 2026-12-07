import { Download, Globe } from "lucide-react";
import { useEffect, useState } from "react";
import { site } from "../data/site";
import {
	type Architecture,
	detectDownloadSystem,
	homeDownload,
	isMobileDevice,
	type Platform,
} from "../lib/download-utils";
import { useRelease } from "../lib/use-release";

// `direct` makes the main button a plain link to the installer asset for the
// visitor's system on github.com (an attachment, so the browser downloads the
// file and stays on this page). The system is read after render. Unknown
// systems link to /download/. The file only downloads when the visitor clicks.
export default function Actions({
	compact = false,
	direct = false,
}: {
	compact?: boolean;
	direct?: boolean;
}) {
	const release = useRelease();
	const [system, setSystem] = useState<{
		platform: Platform | null;
		architecture: Architecture | "";
	} | null>(null);
	const [mobile, setMobile] = useState(false);
	useEffect(() => {
		setMobile(isMobileDevice(navigator));
		let active = true;
		void detectDownloadSystem(navigator).then((detected) => {
			if (active) setSystem(detected);
		});
		return () => {
			active = false;
		};
	}, []);
	const platform = system?.platform ?? null;
	const artifact = direct ? homeDownload(release.artifacts, system) : null;
	const label = compact
		? "Download"
		: platform
			? `Download for ${platform}`
			: "Download SolidCraft";
	if (direct && mobile)
		return (
			<div className="actions">
				<a className="button primary" href={site.app}>
					<Globe aria-hidden="true" size={18} strokeWidth={1.5} />
					Try in your browser
				</a>
				<a className="button secondary" href="/download/">
					<Download aria-hidden="true" size={18} strokeWidth={1.5} />
					Download for desktop
				</a>
			</div>
		);
	return (
		<div className={`actions${compact ? " compact" : ""}`}>
			<div className="primary-action">
				<a className="button primary" href={artifact?.url ?? "/download/"}>
					<Download aria-hidden="true" size={18} strokeWidth={1.5} />
					{label}
				</a>
				{direct && (
					<div className="download-links">
						<a className="small other-downloads" href="/download/">
							Other downloads
						</a>
					</div>
				)}
			</div>
			<a className="button secondary" href={site.app}>
				<Globe aria-hidden="true" size={18} strokeWidth={1.5} />
				Try in your browser
			</a>
		</div>
	);
}
