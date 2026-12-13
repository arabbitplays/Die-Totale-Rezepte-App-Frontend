{
  description = "React frontend for Die Totale Rezepte App";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-25.05";
  };

  outputs =
    { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];

      forAllSystems = function:
        nixpkgs.lib.genAttrs systems (system:
          function (import nixpkgs { inherit system; }));
    in
    {
      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = with pkgs; [
            # Node.js 22 matches .nvmrc and the Docker build image.
            nodejs_22

            # Handy while working on the project.
            nixpkgs-fmt
          ];

          shellHook = ''
            echo "dTRA frontend dev shell"
            echo "Node $(node --version) / npm $(npm --version)"
            echo "Run 'npm install' once, then 'npm run dev'."
          '';
        };
      });

      formatter = forAllSystems (pkgs: pkgs.nixpkgs-fmt);
    };
}
