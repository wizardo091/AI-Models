pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract TestPacaToken is ERC20 {
    constructor() ERC20("TestPacaToken", "TestPacaToken") {
        _mint(msg.sender, 1000_000_000 ether);
    }
}
