const html = `
<p class="empty" hidden data-localize="noHistory">This item hasn't been checked out yet.</p>
<div class="table-wrap panel" hidden>
    <table>
        <thead>
            <tr>
                <th scope="col" data-localize="colPerson">Person</th>
                <th scope="col" data-localize="colOut">Checked out</th>
                <th scope="col" data-localize="colDue">Due</th>
                <th scope="col" data-localize="colIn">Checked in</th>
                <th scope="col" data-localize="colCondition">Condition</th>
                <th scope="col" data-localize="colNote">Note</th>
            </tr>
        </thead>
        <tbody></tbody>
    </table>
</div>
`;

export default html;
