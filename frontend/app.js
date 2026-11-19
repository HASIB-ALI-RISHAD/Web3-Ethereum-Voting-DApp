// Update with your Deployed To address from `forge create`
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; 

const CONTRACT_ABI = [
    "function admin() view returns (address)",
    "function candidatesCount() view returns (uint256)",
    "function totalVotes() view returns (uint256)",
    "function MAX_VOTES() view returns (uint256)",
    "function electionId() view returns (uint256)", 
    "function candidates(uint256) view returns (uint256 id, string name, uint256 voteCount, string ipfsImageHash)",
    "function hasVoted(address) view returns (uint256)", 
    "function addCandidate(string _name, string _ipfsImageHash)",
    "function vote(uint256 _candidateId)",
    "event CandidateAdded(uint256 id, string name, string ipfsImageHash)",
    "event VotedEvent(uint256 indexed candidateId, address voter)",
    "function resetElection()",
    "event ElectionReset(uint256 newElectionId)"
];

const App = {
    provider: null, signer: null, contract: null, account: null, isRendering: false,

    init: async function() {
        if (typeof window.ethereum === 'undefined') await new Promise(r => setTimeout(r, 1000));
        if (window.ethereum) {
            try {
                this.provider = new ethers.BrowserProvider(window.ethereum);
                await this.provider.send("eth_requestAccounts", []);
                this.signer = await this.provider.getSigner();
                this.account = await this.signer.getAddress();
                this.contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, this.signer);
                
                $("#accountAddress").text("Connected: " + this.account);
                
                window.ethereum.on('accountsChanged', async (accounts) => {
                    this.account = accounts[0];
                    this.signer = await this.provider.getSigner();
                    this.contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, this.signer);
                    $("#accountAddress").text("Connected: " + this.account);
                    this.render();
                });

                this.listenForEvents();

                await this.render();
            } catch (err) { alert("Failed to connect: " + err.message); }
        } else { alert("MetaMask not installed!"); }
    },

    render: async function() {
        if (this.isRendering) return;
        this.isRendering = true;
        try {
            const count = await this.contract.candidatesCount();
            const adminAddress = await this.contract.admin();
            const totalVotes = await this.contract.totalVotes();
            const maxVotes = await this.contract.MAX_VOTES();
            const currentElectionId = await this.contract.electionId(); 
            const isAdmin = this.account.toLowerCase() === adminAddress.toLowerCase();

            $("#adminArea").toggle(isAdmin);

            let tableHtml = "", selectHtml = "", statsHtml = "";
            for (let i = 1; i <= count; i++) {
                const c = await this.contract.candidates(i);
                tableHtml += `<tr><td><img src="https://gateway.pinata.cloud/ipfs/${c[3]}" width="40" class="rounded-circle"> ${c[1]}</td><td>${c[2]}</td></tr>`;
                statsHtml += `<li class="list-group-item d-flex align-items-center justify-content-between">
                                <div><img src="https://gateway.pinata.cloud/ipfs/${c[3]}" width="40" class="rounded-circle me-3"> ${c[1]}</div>
                                <b>${c[2]} votes</b>
                            </li>`;
                selectHtml += `<option value="${c[0]}">${c[1]}</option>`;
            }
            $("#candidatesResults").html(tableHtml);
            $("#candidatesSelect").html(selectHtml);
            $("#winnerStats").html(statsHtml);

            if (totalVotes >= maxVotes) {
                $("#votingArea").hide();
                $("#winnerBanner").show();
            } else {
                $("#votingArea").show();
                $("#winnerBanner").hide();
                const voteId = await this.contract.hasVoted(this.account);
                const hasVotedInCurrent = (voteId.toString() === currentElectionId.toString());
                
                if (isAdmin) {
                    $("#votingForm").hide();
                    $("#alreadyVotedMsg").text("Admin account cannot cast votes.").show();
                } else if (hasVotedInCurrent) {
                    $("#votingForm").hide();
                    $("#alreadyVotedMsg").text("You have already cast a vote.").show();
                } else {
                    $("#votingForm").show();
                    $("#alreadyVotedMsg").hide();
                }
            }
        } catch (err) { console.error(err); }
        this.isRendering = false;
    },

    addCandidate: async function() {
        const name = $("#candidateName").val();
        const file = document.getElementById("candidateImage").files[0];
        if(!file) return alert("Please select an image");
        
        $("#addBtn").text("Uploading...").prop("disabled", true);
        try {
            // First, bypass Ethereum and upload strictly to IPFS Pinata
            const hash = await window.uploadToIPFS(file);
            // Second, send the tiny returned Hash to our Smart Contract
            const tx = await this.contract.addCandidate(name, hash);
            await tx.wait(); // Wait for block confirmation
            $("#candidateName").val("");
        } catch(e) { console.error(e); }
        $("#addBtn").text("Add Candidate").prop("disabled", false);
    },
    
    castVote: async function() {
        const id = $("#candidatesSelect").val();
        try {
            const tx = await this.contract.vote(id);
            await tx.wait();
        } catch (error) { alert("Vote failed. Check console."); }
    },

    listenForEvents: function() {
        this.contract.on("VotedEvent", () => this.render());
        this.contract.on("CandidateAdded", () => this.render());
        this.contract.on("ElectionReset", () => this.render());
    },

    resetElection: async function() {
        try {
            const tx = await this.contract.resetElection();
            await tx.wait();
            alert("Election reset successfully!");
        } catch (error) { alert("Reset failed: " + error.message); }
    }
};

$(function() { App.init(); });
