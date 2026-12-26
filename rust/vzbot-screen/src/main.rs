//! `vzbot-screen`: Valve Oil's VO screen on its own, for VZbot. `vzbot-screen render STATE.json OUT.png` draws a state
//! file without a printer.

fn main() -> std::process::ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.first().map(String::as_str) == Some("--version") {
        println!("{}", vo_screen::VERSION);
        return std::process::ExitCode::SUCCESS;
    }
    vo_screen::run(&args)
}
