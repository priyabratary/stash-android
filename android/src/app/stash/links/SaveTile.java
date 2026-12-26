package app.stash.links;

import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

public final class SaveTile extends TileService {
    @Override public void onStartListening() {
        super.onStartListening();
        Tile tile=getQsTile();
        if(tile!=null){
            tile.setState(Tile.STATE_INACTIVE);
            if(Build.VERSION.SDK_INT>=29) tile.setSubtitle("Copied link");
            tile.updateTile();
        }
    }
    @Override public void onClick() {
        super.onClick();
        if(isLocked()) unlockAndRun(this::show);
        else show();
    }
    private void show(){
        Intent intent=new Intent(this,QuickSave.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS);
        if(Build.VERSION.SDK_INT>=34){
            startActivityAndCollapse(PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_IMMUTABLE));
        }else startActivityAndCollapse(intent);
    }
}
